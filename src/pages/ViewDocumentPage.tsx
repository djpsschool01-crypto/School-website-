import React, { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, Download, Link2, Check, Loader2 } from 'lucide-react';
import { loadDisclosureBlob } from '../services/schoolService';
import { humanizeFirestoreError } from '../lib/firebase';
import { useApp } from '../context/AppContext';
import type { RoutePath } from '../types/school';

interface ViewDocumentPageProps {
  docId: string | null;
  navigate: (to: RoutePath) => void;
}

export const ViewDocumentPage: React.FC<ViewDocumentPageProps> = ({ docId, navigate }) => {
  const { pushToast } = useApp();
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [title, setTitle] = useState('Loading document...');
  const [fileName, setFileName] = useState('document');
  const [mimeType, setMimeType] = useState('application/pdf');
  const [blobUrl, setBlobUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let activeUrl = '';
    let cancelled = false;

    async function run() {
      if (!docId) {
        setTitle('Document not available');
        setErrorMsg('No document ID was provided.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setErrorMsg('');
      try {
        const res = await loadDisclosureBlob(docId);
        if (cancelled) return;
        activeUrl = URL.createObjectURL(res.blob);
        setTitle(res.title);
        setFileName(res.fileName);
        setMimeType(res.mimeType);
        setBlobUrl(activeUrl);
      } catch (err) {
        if (cancelled) return;
        setTitle('Document not available');
        setErrorMsg(humanizeFirestoreError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void run();

    return () => {
      cancelled = true;
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [docId]);

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/view-document?id=${docId || ''}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      pushToast('Share link copied.', 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      pushToast(shareUrl, 'info');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <button
        type="button"
        onClick={() => navigate('/mandatory-disclosure')}
        className="mb-8 inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-[var(--accent-gold)] transition hover:underline underline-offset-4"
      >
        <ArrowLeft className="h-4 w-4" />
        All Disclosure Documents
      </button>

      <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-4xl">
        {title}
      </h1>

      {!loading && blobUrl && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a
            href={blobUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-5 text-sm font-semibold text-[var(--accent-gold-contrast)] transition hover:bg-[var(--accent-gold-hover)]"
          >
            <ExternalLink className="h-4 w-4" />
            Open
          </a>
          <a
            href={blobUrl}
            download={fileName}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[var(--border-accent)] px-5 text-sm font-medium text-[var(--accent-gold)] transition hover:bg-[var(--accent-gold-soft)]"
          >
            <Download className="h-4 w-4" />
            Download
          </a>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] px-4 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--border-accent)]"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Link2 className="h-4 w-4 text-[var(--accent-gold)]" />}
            {copied ? 'Copied' : 'Copy Link'}
          </button>
        </div>
      )}

      <div className="mt-6 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-24 text-[var(--text-secondary)]">
            <Loader2 className="h-7 w-7 animate-spin text-[var(--accent-gold)]" />
            <p className="text-sm">Reassembling document chunks from Firestore...</p>
          </div>
        ) : errorMsg ? (
          <div className="px-6 py-20 text-center text-sm text-rose-500">
            {errorMsg}
          </div>
        ) : mimeType.startsWith('image/') ? (
          <img
            src={blobUrl}
            alt={title}
            className="mx-auto max-h-[82vh] w-auto object-contain p-2"
          />
        ) : (
          <object
            data={blobUrl}
            type={mimeType}
            className="h-[78vh] w-full bg-white"
          >
            <div className="p-10 text-center text-sm text-[var(--text-secondary)]">
              PDF preview is not supported inline on this device. Please use the Open or Download buttons above.
            </div>
          </object>
        )}
      </div>
    </div>
  );
};
