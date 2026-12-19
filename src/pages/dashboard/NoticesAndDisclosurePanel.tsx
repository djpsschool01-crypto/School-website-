import React, { useEffect, useState, useCallback } from 'react';
import {
  Send,
  Trash2,
  Loader2,
  Upload,
  Eye,
  Link2,
  Check,
  RefreshCw,
} from 'lucide-react';
import {
  createNotice,
  deleteDisclosureDocument,
  fetchDisclosures,
  fetchNotices,
  removeNotice,
  uploadDisclosureDocument,
} from '../../services/schoolService';
import { humanizeFirestoreError, MAX_DISCLOSURE_FILE_MB } from '../../lib/firebase';
import { formatFileSize, formatIndianDate, isValidHttpUrl } from '../../lib/sanitize';
import { useApp } from '../../context/AppContext';
import type { DisclosureRecord, NoticeRecord, RoutePath } from '../../types/school';

/* ==================== NOTICES PANEL (djps-website-3a826) ==================== */

export const NoticesPanel: React.FC = () => {
  const { pushToast } = useApp();
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [link, setLink] = useState('');
  const [category, setCategory] = useState('Official Notice');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setNotices(await fetchNotices(60));
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (link.trim() && !isValidHttpUrl(link)) {
      pushToast('Optional link must start with http:// or https://', 'error');
      return;
    }
    setPosting(true);
    try {
      await createNotice({ title, description, link: link || null, category });
      setTitle('');
      setDescription('');
      setLink('');
      pushToast('Notice published to live board!', 'success');
      await load();
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setPosting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this notice from the live Notice Board?')) return;
    try {
      await removeNotice(id);
      setNotices((prev) => prev.filter((n) => n.id !== id));
      pushToast('Notice deleted.', 'info');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Notices &amp; Updates
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Connected live to <span className="font-mono-nums">djps-website-3a826 / Notices</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--text-primary)]"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-[var(--accent-gold)] ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <form
        onSubmit={handlePost}
        className="space-y-4 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-6"
      >
        <h2 className="font-display text-xl font-semibold text-[var(--accent-gold)]">
          Post a New Notice
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Annual Sports Day — Registration Open"
              className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
            >
              <option>Official Notice</option>
              <option>Examination</option>
              <option>Holiday</option>
              <option>Event</option>
              <option>Admission</option>
              <option>Class Circular</option>
            </select>
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Description</label>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Write full details for parents and students..."
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
            External Link (optional PDF, form, or page URL)
          </label>
          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://..."
            className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={posting}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-6 text-sm font-semibold text-[var(--accent-gold-contrast)] transition hover:bg-[var(--accent-gold-hover)] disabled:opacity-60"
        >
          {posting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {posting ? 'Posting...' : 'Post Notice'}
        </button>
      </form>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        <h2 className="font-display mb-4 text-xl font-semibold text-[var(--text-primary)]">
          Existing Notices ({notices.length})
        </h2>
        {loading ? (
          <p className="py-6 text-center text-sm text-[var(--text-muted)]">Loading notices...</p>
        ) : notices.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--text-muted)]">No notices posted yet.</p>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {notices.map((n) => (
              <div key={n.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">{n.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {n.description}
                  </p>
                  <p className="font-mono-nums mt-2 text-xs text-[var(--text-muted)]">
                    {formatIndianDate(n.timestampMs)} · {n.category || 'Official Notice'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(n.id)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-rose-500/35 px-3 text-xs font-medium text-rose-500 transition hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== MANDATORY DISCLOSURE PANEL (chunked in djpschool) ==================== */

export const DisclosuresPanel: React.FC<{
  navigate: (to: RoutePath, query?: Record<string, string>) => void;
}> = ({ navigate }) => {
  const { pushToast } = useApp();
  const [docs, setDocs] = useState<DisclosureRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDocs(await fetchDisclosures(60));
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      pushToast('Please select a PDF or image file.', 'error');
      return;
    }
    if (file.size > MAX_DISCLOSURE_FILE_MB * 1024 * 1024) {
      pushToast(`File must be ${MAX_DISCLOSURE_FILE_MB} MB or smaller.`, 'error');
      return;
    }
    setUploading(true);
    setProgress(0);
    try {
      await uploadDisclosureDocument(title, file, setProgress);
      setTitle('');
      setFile(null);
      pushToast('Document uploaded in chunks successfully!', 'success');
      await load();
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleDelete = async (docItem: DisclosureRecord) => {
    if (!window.confirm(`Delete "${docItem.title}" and all its stored chunks?`)) return;
    try {
      await deleteDisclosureDocument(docItem.id, docItem.chunks);
      setDocs((prev) => prev.filter((d) => d.id !== docItem.id));
      pushToast('Disclosure document deleted.', 'info');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  const handleCopy = async (id: string) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/view-document?id=${id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(id);
      pushToast('Document link copied.', 'success');
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      pushToast(shareUrl, 'info');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Mandatory Disclosure
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Stores PDFs and images in chunked base64 documents inside <span className="font-mono-nums">djpschool / MandatoryDisclosure</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--text-primary)]"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-[var(--accent-gold)] ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <form
        onSubmit={handleUpload}
        className="space-y-4 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-6"
      >
        <h2 className="font-display text-xl font-semibold text-[var(--accent-gold)]">
          Upload Document (Max {MAX_DISCLOSURE_FILE_MB} MB)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Document Name</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Affiliation Letter / Fee Structure"
              className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">PDF or Image File</label>
            <input
              type="file"
              required
              accept="application/pdf,image/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] file:mr-3 file:rounded file:border-0 file:bg-[var(--accent-gold-soft)] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[var(--accent-gold)]"
            />
          </div>
        </div>

        {uploading && (
          <div className="space-y-1.5">
            <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className="h-full bg-[var(--accent-gold)] transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="font-mono-nums text-xs text-[var(--text-muted)]">
              Uploading chunks... {progress}%
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={uploading}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-6 text-sm font-semibold text-[var(--accent-gold-contrast)] transition hover:bg-[var(--accent-gold-hover)] disabled:opacity-60"
        >
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {uploading ? 'Uploading...' : 'Upload Document'}
        </button>
      </form>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        <h2 className="font-display mb-4 text-xl font-semibold text-[var(--text-primary)]">
          Uploaded Documents ({docs.length})
        </h2>
        {loading ? (
          <p className="py-6 text-center text-sm text-[var(--text-muted)]">Loading documents...</p>
        ) : docs.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--text-muted)]">No documents uploaded yet.</p>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {docs.map((item, idx) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    <span className="font-mono-nums mr-2 text-[var(--accent-gold)]">{idx + 1}.</span>
                    {item.title}
                  </p>
                  <p className="font-mono-nums mt-0.5 text-xs text-[var(--text-muted)]">
                    {item.fileName} · {formatFileSize(item.size)} · {item.chunks} chunks
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('/view-document', { id: item.id })}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-accent)] px-3 text-xs font-medium text-[var(--accent-gold)]"
                  >
                    <Eye className="h-3.5 w-3.5" /> View
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopy(item.id)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--text-primary)]"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3.5 w-3.5" /> Copy Link
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-rose-500/35 px-3 text-xs font-medium text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
