import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  ChevronDown,
  Eye,
  FileText,
  BookOpen,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { safeExternalUrl } from '../lib/sanitize';
import type { RoutePath } from '../types/school';

interface AcademicArchivePageProps {
  mode: 'papers' | 'curricular';
  navigate: (to: RoutePath) => void;
}

export const AcademicArchivePage: React.FC<AcademicArchivePageProps> = ({ mode, navigate }) => {
  const { academics } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedStage, setSelectedStage] = useState<string | null>(null);
  const [openYear, setOpenYear] = useState<string | null>(null);

  const isPapers = mode === 'papers';

  const stageButtons = isPapers
    ? [
        { key: 'X', num: 'X', label: 'Class 10' },
        { key: 'XII', num: 'XII', label: 'Class 12' },
      ]
    : [
        { key: 'SEC', num: 'IX–X', label: 'Secondary' },
        { key: 'SRSEC', num: 'XI–XII', label: 'Senior Secondary' },
      ];

  const getYearsMap = (key: string) => {
    if (isPapers) {
      return key === 'X' ? academics.pypData.X : academics.pypData.XII;
    }
    return key === 'SEC' ? academics.syllabusData.SEC : academics.syllabusData.SRSEC;
  };

  const openModal = () => {
    setSelectedStage(null);
    setOpenYear(null);
    setModalOpen(true);
  };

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
        ].map((item) => {
          const active = (isPapers && item.path === '/papers') || (!isPapers && item.path === '/curricular');
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className={`min-h-[38px] whitespace-nowrap rounded-md px-3.5 text-xs font-medium transition ${
                active
                  ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-contrast)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="mx-auto max-w-2xl">
        <header className="text-center">
          <p className="text-xs font-medium tracking-[0.18em] text-[var(--accent-gold)]">
            CBSE Official Resource
          </p>
          <h1 className="font-display mt-2 text-4xl font-bold text-[var(--text-primary)]">
            {isPapers ? 'Previous Year Papers' : 'CBSE Curricular'}
          </h1>
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            {isPapers
              ? 'Official CBSE Sample & Previous Year Question Papers for Class X and XII (2015–16 to 2025–26).'
              : 'Official CBSE Curriculum for Secondary (IX–X) and Senior Secondary (XI–XII), 2023–24 to 2026–27.'}
          </p>
        </header>

        <button
          type="button"
          onClick={openModal}
          className="mt-10 flex w-full items-center gap-4 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] px-5 py-6 text-left transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--border-accent)] text-[var(--accent-gold)]">
            {isPapers ? <FileText className="h-5 w-5" /> : <BookOpen className="h-5 w-5" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold text-[var(--text-primary)]">
              {isPapers ? 'View Previous Year Papers' : 'View Curriculum Archive'}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {isPapers ? 'Select class → year → subject' : 'Select stage → year → subject'}
            </p>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-[var(--accent-gold)]" />
        </button>

        {/* Inline quick access cards */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {stageButtons.map((btn) => (
            <button
              key={btn.key}
              type="button"
              onClick={() => {
                setSelectedStage(btn.key);
                const firstYear = Object.keys(getYearsMap(btn.key))[0] || null;
                setOpenYear(firstYear);
                setModalOpen(true);
              }}
              className="flex flex-col items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-6 transition hover:border-[var(--border-accent)]"
            >
              <span className="font-display text-3xl font-bold text-[var(--accent-gold)]">
                {btn.num}
              </span>
              <span className="text-sm font-medium text-[var(--text-primary)]">{btn.label}</span>
              <span className="font-mono-nums text-xs text-[var(--text-muted)]">
                {Object.keys(getYearsMap(btn.key)).length} academic years
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Stepped Modal / Bottom Sheet */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[1150] flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="animate-fade-up max-h-[84vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-[var(--border-accent)] bg-[var(--bg-canvas)] p-6 shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
              <div className="flex items-center gap-3">
                {selectedStage && (
                  <button
                    type="button"
                    onClick={() => setSelectedStage(null)}
                    className="inline-flex min-h-[34px] items-center gap-1 text-xs font-semibold text-[var(--accent-gold)]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back
                  </button>
                )}
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {selectedStage
                    ? `${stageButtons.find((b) => b.key === selectedStage)?.label} — Select Year`
                    : isPapers
                      ? 'Select Class'
                      : 'Select Stage'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close archive"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] text-[var(--accent-gold)] transition hover:border-[var(--border-accent)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!selectedStage ? (
              <div className="mt-6 grid grid-cols-2 gap-4">
                {stageButtons.map((btn) => (
                  <button
                    key={btn.key}
                    type="button"
                    onClick={() => {
                      setSelectedStage(btn.key);
                      setOpenYear(Object.keys(getYearsMap(btn.key))[0] || null);
                    }}
                    className="flex flex-col items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-8 transition hover:border-[var(--border-accent)]"
                  >
                    <span className="font-display text-3xl font-bold text-[var(--accent-gold)]">
                      {btn.num}
                    </span>
                    <span className="text-sm font-medium text-[var(--text-primary)]">{btn.label}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-5 space-y-2.5">
                {Object.entries(getYearsMap(selectedStage)).map(([year, subjects]) => {
                  const isOpen = openYear === year;
                  return (
                    <div
                      key={year}
                      className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenYear(isOpen ? null : year)}
                        className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-[var(--text-primary)]"
                      >
                        <span className="font-mono-nums">{year}</span>
                        <ChevronDown
                          className={`h-4 w-4 text-[var(--accent-gold)] transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="space-y-1.5 border-t border-[var(--border-hairline)] p-3">
                          {subjects.map(([subjLabel, url, na], i) => (
                            <a
                              key={`${year}-${i}`}
                              href={na ? undefined : safeExternalUrl(url)}
                              target={na ? undefined : '_blank'}
                              rel={na ? undefined : 'noopener noreferrer'}
                              aria-disabled={na}
                              className={`flex min-h-[42px] items-center justify-between gap-3 rounded-lg px-3.5 py-2 text-sm transition ${
                                na
                                  ? 'pointer-events-none opacity-40'
                                  : 'bg-[var(--accent-gold-soft)]/60 text-[var(--text-primary)] hover:bg-[var(--accent-gold-soft)]'
                              }`}
                            >
                              <span>{subjLabel}</span>
                              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--accent-gold)]">
                                <Eye className="h-3.5 w-3.5" />
                                View
                              </span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
