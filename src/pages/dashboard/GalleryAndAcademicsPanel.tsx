import React, { useState } from 'react';
import { Plus, Trash2, Loader2, Save, Database } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { GALLERY_CATEGORIES } from '../../data/defaultSiteData';
import { SmartImage } from '../../components/SmartImage';
import {
  deleteGalleryItem,
  saveAcademicCatalog,
  saveGalleryItem,
  seedDefaultGallery,
} from '../../services/schoolService';
import { humanizeFirestoreError } from '../../lib/firebase';
import { isValidHttpUrl, makeId } from '../../lib/sanitize';
import type { AcademicCatalog, GalleryCategory } from '../../types/school';

/* ==================== GALLERY MANAGER ==================== */

export const GalleryManagerPanel: React.FC = () => {
  const { galleryItems, refreshGallery, userProfile, pushToast } = useApp();
  const [cat, setCat] = useState<GalleryCategory>('infra');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const visible = galleryItems.filter((g) => g.category === cat);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidHttpUrl(imageUrl) || !imageUrl.trim()) {
      pushToast('Please enter a valid https:// image URL.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveGalleryItem({
        id: makeId('gal'),
        category: cat,
        title: title.trim(),
        caption: caption.trim(),
        imageUrl: imageUrl.trim(),
        order: visible.length + 1,
        uploadedBy: userProfile?.email || 'staff',
        createdAt: Date.now(),
      });
      setTitle('');
      setCaption('');
      setImageUrl('');
      await refreshGallery();
      pushToast('Photo added to live gallery!', 'success');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this photo from the gallery?')) return;
    try {
      await deleteGalleryItem(id);
      await refreshGallery();
      pushToast('Photo removed.', 'info');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  const handleSeed = async () => {
    if (!window.confirm('Save all 41 built-in DJPS photos into Firestore GalleryItems so you can edit or delete any of them?')) return;
    setSeeding(true);
    try {
      await seedDefaultGallery();
      await refreshGallery();
      pushToast('All default DJPS gallery photos synced to Firestore!', 'success');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Gallery Manager
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Upload photo URLs across Infrastructure, Events, Sports, Teacher's Day, Awards &amp; Moments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSeed()}
          disabled={seeding}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-accent)] bg-[var(--bg-surface)] px-4 text-xs font-medium text-[var(--accent-gold)] disabled:opacity-60"
        >
          {seeding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Database className="h-3.5 w-3.5" />}
          Sync Default Photos
        </button>
      </div>

      {/* Category Switcher */}
      <div className="flex flex-wrap gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5">
        {GALLERY_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCat(c.id)}
            className={`min-h-[38px] whitespace-nowrap rounded-md px-3.5 text-xs font-medium transition ${
              cat === c.id
                ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-contrast)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleAdd}
        className="grid gap-4 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-6 sm:grid-cols-2"
      >
        <div className="sm:col-span-2">
          <h2 className="font-display text-lg font-semibold text-[var(--accent-gold)]">
            Add Photo to {GALLERY_CATEGORIES.find((c) => c.id === cat)?.label}
          </h2>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Science Exhibition 2026"
            className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Image URL (https://)</label>
          <input
            type="url"
            required
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://i.ibb.co/..."
            className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)]"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Caption (optional)</label>
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Short description shown in lightbox"
            className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)]"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-6 text-sm font-semibold text-[var(--accent-gold-contrast)] disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add Photo
          </button>
        </div>
      </form>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {visible.map((item) => (
          <div
            key={item.id}
            className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          >
            <div className="aspect-[4/3] overflow-hidden bg-[var(--bg-elevated)]">
              <SmartImage src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
            </div>
            <div className="flex items-center justify-between gap-2 p-3">
              <p className="truncate text-xs font-medium text-[var(--text-primary)]">{item.title}</p>
              <button
                type="button"
                onClick={() => void handleDelete(item.id)}
                aria-label={`Delete ${item.title}`}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-rose-500/35 text-rose-500 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ==================== ACADEMICS EDITOR (Papers & Curricular) ==================== */

export const AcademicsEditorPanel: React.FC = () => {
  const { academics, setAcademicsLocal, pushToast } = useApp();
  const [draft, setDraft] = useState<AcademicCatalog>(academics);
  const [kind, setKind] = useState<'pyp' | 'syl'>('pyp');
  const [stage, setStage] = useState<string>('X');
  const [year, setYear] = useState<string>('2025-26');
  const [newSubj, setNewSubj] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const stageMap =
    kind === 'pyp'
      ? (stage === 'XII' ? draft.pypData.XII : draft.pypData.X)
      : (stage === 'SRSEC' ? draft.syllabusData.SRSEC : draft.syllabusData.SEC);

  const years = Object.keys(stageMap);
  const activeYear = years.includes(year) ? year : years[0] || '';
  const items = stageMap[activeYear] || [];

  const switchKind = (next: 'pyp' | 'syl') => {
    setKind(next);
    setStage(next === 'pyp' ? 'X' : 'SEC');
    setYear(next === 'pyp' ? '2025-26' : '2026-27');
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubj.trim() || !isValidHttpUrl(newUrl)) {
      pushToast('Enter a subject name and a valid https:// PDF link.', 'error');
      return;
    }
    const next = structuredClone(draft);
    const target =
      kind === 'pyp'
        ? next.pypData[stage as 'X' | 'XII']
        : next.syllabusData[stage as 'SEC' | 'SRSEC'];
    if (!target[activeYear]) target[activeYear] = [];
    target[activeYear].push([newSubj.trim(), newUrl.trim()]);
    setDraft(next);
    setNewSubj('');
    setNewUrl('');
  };

  const handleRemoveLink = (idx: number) => {
    const next = structuredClone(draft);
    const target =
      kind === 'pyp'
        ? next.pypData[stage as 'X' | 'XII']
        : next.syllabusData[stage as 'SEC' | 'SRSEC'];
    target[activeYear] = (target[activeYear] || []).filter((_, i) => i !== idx);
    setDraft(next);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveAcademicCatalog(draft);
      setAcademicsLocal(draft);
      pushToast('Academic archive saved live!', 'success');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            CBSE Archives Editor
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Add or update official PDF links for Previous Year Papers and CBSE Curricular.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-5 text-xs font-semibold text-[var(--accent-gold-contrast)] disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Archive Live
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="flex gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
          <button
            type="button"
            onClick={() => switchKind('pyp')}
            className={`min-h-[38px] rounded-md px-4 text-xs font-medium ${
              kind === 'pyp' ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-contrast)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            CBSE Papers
          </button>
          <button
            type="button"
            onClick={() => switchKind('syl')}
            className={`min-h-[38px] rounded-md px-4 text-xs font-medium ${
              kind === 'syl' ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-contrast)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            CBSE Curricular
          </button>
        </div>

        <select
          value={stage}
          onChange={(e) => setStage(e.target.value)}
          className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs text-[var(--text-primary)]"
        >
          {kind === 'pyp' ? (
            <>
              <option value="X">Class X</option>
              <option value="XII">Class XII</option>
            </>
          ) : (
            <>
              <option value="SEC">Secondary (IX–X)</option>
              <option value="SRSEC">Senior Secondary (XI–XII)</option>
            </>
          )}
        </select>

        <select
          value={activeYear}
          onChange={(e) => setYear(e.target.value)}
          className="font-mono-nums min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs text-[var(--text-primary)]"
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      <form
        onSubmit={handleAddLink}
        className="grid gap-3 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-5 sm:grid-cols-[200px_1fr_auto]"
      >
        <input
          type="text"
          required
          value={newSubj}
          onChange={(e) => setNewSubj(e.target.value)}
          placeholder="Subject title"
          className="min-h-[44px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)]"
        />
        <input
          type="url"
          required
          value={newUrl}
          onChange={(e) => setNewUrl(e.target.value)}
          placeholder="https://cbseacademic.nic.in/...pdf"
          className="min-h-[44px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)]"
        />
        <button
          type="submit"
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-gold)] px-5 text-xs font-semibold text-[var(--accent-gold-contrast)]"
        >
          <Plus className="h-4 w-4" /> Add Link
        </button>
      </form>

      <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5">
        {items.map(([label, url], idx) => (
          <div key={`${label}-${idx}`} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[var(--text-primary)]">{label}</p>
              <p className="truncate font-mono-nums text-xs text-[var(--text-muted)]">{url}</p>
            </div>
            <button
              type="button"
              onClick={() => handleRemoveLink(idx)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-500/35 text-rose-500"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
