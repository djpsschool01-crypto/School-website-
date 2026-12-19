import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import { NCERT_DATA } from '../data/defaultSiteData';
import type { RoutePath } from '../types/school';

interface EbookPageProps {
  navigate: (to: RoutePath) => void;
}

export const EbookPage: React.FC<EbookPageProps> = ({ navigate }) => {
  const [cls, setCls] = useState('');
  const [subject, setSubject] = useState('');
  const [bookIdx, setBookIdx] = useState('');
  const [chapter, setChapter] = useState('');

  const subjects = cls ? Object.keys(NCERT_DATA[cls] || {}) : [];
  const books = cls && subject ? NCERT_DATA[cls]?.[subject] || [] : [];
  const selectedBook = bookIdx !== '' ? books[Number(bookIdx)] : undefined;
  const maxChapters = selectedBook ? selectedBook[2] : 0;

  const pdfUrl =
    selectedBook && chapter
      ? `https://ncert.nic.in/textbook/pdf/${selectedBook[1]}${String(chapter).padStart(2, '0')}.pdf`
      : '';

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
              item.path === '/ebook'
                ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-contrast)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-medium tracking-[0.16em] text-[var(--accent-gold)]">
          NCERT E-Books · Official Source
        </p>
        <h1 className="font-display mt-2 text-3xl font-bold leading-tight text-[var(--text-primary)] sm:text-5xl">
          Get any NCERT chapter, as a direct PDF.
        </h1>
        <p className="mt-3 text-sm text-[var(--text-secondary)] sm:text-base">
          Class → Subject → Book → Chapter → Open PDF. Opens the exact chapter PDF directly from ncert.nic.in.
        </p>

        <div className="mt-8 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <div className="space-y-4">
            <div>
              <label htmlFor="ncertClass" className="mb-1.5 block text-xs font-semibold text-[var(--accent-gold)]">
                Class
              </label>
              <select
                id="ncertClass"
                value={cls}
                onChange={(e) => {
                  setCls(e.target.value);
                  setSubject('');
                  setBookIdx('');
                  setChapter('');
                }}
                className="min-h-[48px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
              >
                <option value="">Select class</option>
                {Object.keys(NCERT_DATA).map((c) => (
                  <option key={c} value={c}>
                    Class {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ncertSubject" className="mb-1.5 block text-xs font-semibold text-[var(--accent-gold)]">
                Subject
              </label>
              <select
                id="ncertSubject"
                value={subject}
                disabled={!cls}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setBookIdx('');
                  setChapter('');
                }}
                className="min-h-[48px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">{cls ? 'Select subject' : 'Select class first'}</option>
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ncertBook" className="mb-1.5 block text-xs font-semibold text-[var(--accent-gold)]">
                Book
              </label>
              <select
                id="ncertBook"
                value={bookIdx}
                disabled={!subject}
                onChange={(e) => {
                  setBookIdx(e.target.value);
                  setChapter('');
                }}
                className="min-h-[48px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">{subject ? 'Select book' : 'Select subject first'}</option>
                {books.map(([label], idx) => (
                  <option key={`${label}-${idx}`} value={idx}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ncertChapter" className="mb-1.5 block text-xs font-semibold text-[var(--accent-gold)]">
                Chapter
              </label>
              <select
                id="ncertChapter"
                value={chapter}
                disabled={!selectedBook}
                onChange={(e) => setChapter(e.target.value)}
                className="min-h-[48px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">{selectedBook ? 'Select chapter' : 'Select book first'}</option>
                {Array.from({ length: maxChapters }, (_, i) => i + 1).map((num) => (
                  <option key={num} value={num}>
                    Chapter {num}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-3">
              {pdfUrl ? (
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-7 text-sm font-semibold text-[var(--accent-gold-contrast)] transition hover:bg-[var(--accent-gold-hover)]"
                >
                  Open PDF
                  <ArrowRight className="h-4 w-4" />
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[var(--bg-elevated)] px-7 text-sm font-semibold text-[var(--text-muted)] cursor-not-allowed"
                >
                  Open PDF
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
              <p className="text-xs text-[var(--text-muted)]">
                {pdfUrl
                  ? `Ready: ${selectedBook?.[1]}${String(chapter).padStart(2, '0')}.pdf`
                  : 'Choose class, subject, book, and chapter to continue.'}
              </p>
            </div>
          </div>
        </div>

        <p className="mt-5 text-xs leading-relaxed text-[var(--text-muted)]">
          Links are built directly from NCERT’s official file-naming pattern (book code + chapter number). If a link ever moves after a syllabus revision, open{' '}
          <a
            href="https://ncert.nic.in/textbooks.php?ln=en"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--accent-gold)] hover:underline underline-offset-4"
          >
            NCERT’s textbook portal
            <ExternalLink className="h-3 w-3" />
          </a>{' '}
          as a backup.
        </p>
      </div>
    </div>
  );
};
