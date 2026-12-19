import React from 'react';
import { ArrowLeft, Mail, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SmartImage } from '../components/SmartImage';
import type { RoutePath } from '../types/school';

interface AboutPageProps {
  navigate: (to: RoutePath) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ navigate }) => {
  const { siteConfig, facultyList } = useApp();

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

      <header className="border-b border-[var(--border-hairline)] pb-10 text-center">
        <p className="text-xs font-medium tracking-[0.16em] text-[var(--accent-gold)]">
          CBSE Affiliation No. {siteConfig.affiliationNo} · Est. {siteConfig.establishedYear}
        </p>
        <h1 className="font-display mt-3 text-4xl font-bold text-[var(--text-primary)] sm:text-5xl">
          {siteConfig.aboutHeroTitle}{' '}
          <span className="italic text-[var(--accent-gold)]">{siteConfig.aboutHeroHighlight}</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
          {siteConfig.aboutHeroSubtext}
        </p>
      </header>

      {/* Editorial About Sections */}
      <div className="mt-12 space-y-10">
        {siteConfig.aboutSections.map((section, index) => (
          <article
            key={section.id}
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7 sm:p-9"
          >
            <p className="font-mono-nums text-xs text-[var(--accent-gold)]">
              0{index + 1}.
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              {section.title}
            </h2>
            <div className="mt-4 max-w-[70ch] space-y-4 text-[15px] leading-[1.8] text-[var(--text-secondary)]">
              {section.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            {section.quote && (
              <blockquote className="mt-7 border-y border-[var(--border-accent)] py-5 font-display text-lg italic leading-relaxed text-[var(--text-primary)]">
                “{section.quote}”
                {section.quoteAuthor && (
                  <footer className="mt-2 font-sans text-xs font-semibold not-italic text-[var(--accent-gold)]">
                    — {section.quoteAuthor}
                  </footer>
                )}
              </blockquote>
            )}
          </article>
        ))}
      </div>

      {/* Faculty Directory */}
      <section className="mt-16 border-t border-[var(--border-hairline)] pt-14">
        <div className="text-center">
          <p className="text-xs font-medium tracking-[0.16em] text-[var(--accent-gold)]">
            Academic Leadership &amp; Staff
          </p>
          <h2 className="font-display mt-2 text-3xl font-bold text-[var(--text-primary)]">
            Our <span className="text-[var(--accent-gold)]">Faculty</span>
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
            Managed live by the school owner and office administration from the portal dashboard.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {facultyList.map((member) => (
            <div
              key={member.id}
              className="flex flex-col overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--bg-elevated)]">
                <SmartImage
                  src={member.photoUrl || ''}
                  alt={member.name}
                  className="h-full w-full object-cover"
                  objectPosition="center top"
                  fallbackLabel={member.name}
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs text-[var(--accent-gold)]">
                  {member.department} · {member.qualification}
                </p>
                <h3 className="font-display mt-1 text-xl font-semibold text-[var(--text-primary)]">
                  {member.name}
                </h3>
                <p className="text-sm font-medium text-[var(--text-secondary)]">
                  {member.designation}
                </p>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-[var(--text-muted)]">
                  {member.bio}
                </p>
                {(member.email || member.phone) && (
                  <div className="mt-4 flex flex-col gap-1.5 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-secondary)]">
                    {member.email && (
                      <a href={`mailto:${member.email}`} className="flex items-center gap-2 hover:text-[var(--accent-gold)]">
                        <Mail className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                        <span className="truncate">{member.email}</span>
                      </a>
                    )}
                    {member.phone && (
                      <a href={`tel:${member.phone.replace(/\s+/g, '')}`} className="font-mono-nums flex items-center gap-2 hover:text-[var(--accent-gold)]">
                        <Phone className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                        <span>{member.phone}</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
