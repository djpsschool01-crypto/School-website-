import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, X, ExternalLink, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GALLERY_CATEGORIES } from '../data/defaultSiteData';
import { SmartImage } from '../components/SmartImage';
import { safeExternalUrl } from '../lib/sanitize';
import type { GalleryCategory, RoutePath } from '../types/school';

interface GalleryPageProps {
  navigate: (to: RoutePath) => void;
}

export const GalleryPage: React.FC<GalleryPageProps> = ({ navigate }) => {
  const { galleryItems } = useApp();
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>('infra');
  const [queryText, setQueryText] = useState('');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return galleryItems
      .filter((item) => item.category === activeCategory)
      .filter((item) => !q || item.title.toLowerCase().includes(q) || (item.caption || '').toLowerCase().includes(q))
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [galleryItems, activeCategory, queryText]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % filtered.length));
      if (e.key === 'ArrowLeft')
        setLightboxIdx((prev) => (prev === null ? null : (prev - 1 + filtered.length) % filtered.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, filtered.length]);

  const currentCat = GALLERY_CATEGORIES.find((c) => c.id === activeCategory);
  const currentItem = lightboxIdx !== null ? filtered[lightboxIdx] : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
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
          Campus Archive
        </p>
        <h1 className="font-display mt-2 text-4xl font-bold text-[var(--text-primary)] sm:text-5xl">
          Photo <span className="text-[var(--accent-gold)]">Gallery</span>
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--text-secondary)]">
          Moments from campus life, sports, cultural celebrations, and achievements at Divya Jyoti Public School.
        </p>
      </header>

      {/* Filter Tabs + Search */}
      <div className="mt-9 flex flex-col items-center justify-between gap-4 lg:flex-row">
        <div
          role="tablist"
          aria-label="Gallery categories"
          className="flex flex-wrap justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5"
        >
          {GALLERY_CATEGORIES.map((cat) => {
            const count = galleryItems.filter((g) => g.category === cat.id).length;
            const active = cat.id === activeCategory;
            return (
              <button
                key={cat.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.id);
                  setLightboxIdx(null);
                }}
                className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-medium transition sm:text-sm ${
                  active
                    ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-contrast)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat.label} <span className="font-mono-nums opacity-75">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search photos..."
            className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-gold)] focus:outline-none"
          />
        </div>
      </div>

      {/* Category Heading */}
      <div className="mt-10 flex items-baseline justify-between border-b border-[var(--border-hairline)] pb-3">
        <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
          {currentCat?.label}
        </h2>
        <span className="font-mono-nums text-xs text-[var(--text-muted)]">
          {filtered.length} photos
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center">
          <p className="text-sm text-[var(--text-secondary)]">
            No photos matched your search in {currentCat?.label}.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-left transition hover:border-[var(--border-accent)]"
            >
              <SmartImage
                src={item.imageUrl}
                alt={item.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                fallbackLabel={item.title}
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-3 opacity-95 transition-opacity group-hover:opacity-100">
                <p className="truncate text-xs font-medium text-white">{item.title}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      {currentItem && lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-[1150] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxIdx(null)}
          role="dialog"
          aria-modal="true"
          aria-label={currentItem.title}
        >
          <div
            className="relative flex w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">{currentItem.title}</p>
                <p className="font-mono-nums text-xs text-[var(--text-muted)]">
                  {currentCat?.label} · {lightboxIdx + 1} / {filtered.length}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={safeExternalUrl(currentItem.imageUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open original image"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--accent-gold)] transition hover:border-[var(--border-accent)]"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  aria-label="Close lightbox"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-primary)] transition hover:border-[var(--border-accent)] hover:text-[var(--accent-gold)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="relative flex max-h-[72vh] items-center justify-center bg-black">
              <SmartImage
                src={currentItem.imageUrl}
                alt={currentItem.title}
                loading="eager"
                className="max-h-[72vh] w-full object-contain"
                fallbackLabel={currentItem.title}
              />
              {filtered.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setLightboxIdx((lightboxIdx - 1 + filtered.length) % filtered.length)}
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/65 text-white transition hover:border-[var(--accent-gold)] hover:text-[var(--accent-gold)]"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxIdx((lightboxIdx + 1) % filtered.length)}
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/65 text-white transition hover:border-[var(--accent-gold)] hover:text-[var(--accent-gold)]"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>
            {currentItem.caption && (
              <p className="border-t border-[var(--border-hairline)] px-4 py-3 text-sm text-[var(--text-secondary)]">
                {currentItem.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
