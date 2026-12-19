import React, { useEffect, useState, useCallback } from 'react';
import { ArrowLeft, Eye, RefreshCw, FileSignature } from 'lucide-react';
import { fetchDisclosures } from '../services/schoolService';
import { humanizeFirestoreError } from '../lib/firebase';
import { formatFileSize } from '../lib/sanitize';
import type { DisclosureRecord, RoutePath } from '../types/school';

interface MandatoryDisclosurePageProps {
  navigate: (to: RoutePath, query?: Record<string, string>) => void;
}

export const MandatoryDisclosurePage: React.FC<MandatoryDisclosurePageProps> = ({ navigate }) => {
  const [docs, setDocs] = useState<DisclosureRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const list = await fetchDisclosures(60);
      setDocs(list);
    } catch (err) {
      setErrorMsg(humanizeFirestoreError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <button
        type="button"
        onClick={() => navigate('/')}
        className="mb-8 inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-[var(--accent-gold)] transition hover:underline underline-offset-4"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </button>

      <header className="text-center">
        <p className="text-xs font-medium tracking-[0.16em] text-[var(--accent-gold)]">
          CBSE Compliance
        </p>
        <h1 className="font-display mt-2 text-4xl font-bold text-[var(--text-primary)] sm:text-5xl">
          Mandatory <span className="text-[var(--accent-gold)]">Disclosure</span>
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--text-secondary)]">
          Public disclosure of Divya Jyoti Public School, Chandauli as required by CBSE.
        </p>
      </header>

      <div className="mt-10 flex justify-end">
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-accent)] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-[var(--accent-gold)] ${loading ? 'animate-spin' : ''}`} />
          Refresh List
        </button>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-accent)] text-xs text-[var(--accent-gold)]">
                <th className="w-16 px-5 py-4 text-center font-semibold">S.No.</th>
                <th className="px-5 py-4 font-semibold">Document</th>
                <th className="hidden px-5 py-4 font-semibold sm:table-cell">Size</th>
                <th className="w-32 px-5 py-4 text-center font-semibold">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-5 py-4 text-center">
                      <div className="mx-auto h-4 w-6 rounded bg-[var(--bg-elevated)]" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="h-4 w-2/3 rounded bg-[var(--bg-elevated)]" />
                    </td>
                    <td className="hidden px-5 py-4 sm:table-cell">
                      <div className="h-4 w-16 rounded bg-[var(--bg-elevated)]" />
                    </td>
                    <td className="px-5 py-4 text-center">
                      <div className="mx-auto h-8 w-20 rounded bg-[var(--bg-elevated)]" />
                    </td>
                  </tr>
                ))
              ) : errorMsg ? (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center text-sm text-rose-500">
                    {errorMsg}
                  </td>
                </tr>
              ) : docs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center">
                    <FileSignature className="mx-auto mb-3 h-8 w-8 text-[var(--text-muted)]" />
                    <p className="text-sm text-[var(--text-secondary)]">
                      Documents will be available here soon.
                    </p>
                  </td>
                </tr>
              ) : (
                docs.map((item, idx) => (
                  <tr
                    key={item.id}
                    className="transition hover:bg-[var(--bg-elevated)]/60"
                  >
                    <td className="font-mono-nums px-5 py-4 text-center text-[var(--text-muted)]">
                      {idx + 1}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-[var(--text-primary)]">{item.title}</p>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">{item.fileName}</p>
                    </td>
                    <td className="font-mono-nums hidden px-5 py-4 text-xs text-[var(--text-muted)] sm:table-cell">
                      {formatFileSize(item.size)}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <button
                        type="button"
                        onClick={() => navigate('/view-document', { id: item.id })}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-accent)] px-4 text-xs font-medium text-[var(--accent-gold)] transition hover:bg-[var(--accent-gold)] hover:text-[var(--accent-gold-contrast)]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
