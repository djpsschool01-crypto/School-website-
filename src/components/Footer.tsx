import React from 'react';
import { MapPin, Clock, Phone, Mail, Shield, ArrowRight, Facebook, Youtube } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { safeExternalUrl } from '../lib/sanitize';
import type { RoutePath } from '../types/school';

interface FooterProps {
  navigate: (to: RoutePath, query?: Record<string, string>) => void;
}

export const Footer: React.FC<FooterProps> = ({ navigate }) => {
  const { siteConfig, lang } = useApp();
  const isHi = lang === 'hi';

  return (
    <footer className="bg-[var(--footer-bg)] text-[var(--footer-text)]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-3 lg:px-8">
        {/* School Identity */}
        <div>
          <p className="font-display text-2xl font-bold text-white">
            {siteConfig.schoolName}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--footer-muted)]">
            {siteConfig.tagline}
          </p>
          <p className="mt-4 flex items-start gap-2.5 text-sm leading-relaxed text-[var(--footer-muted)]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#d4af37]" />
            <span>{siteConfig.address}</span>
          </p>
          <p className="font-mono-nums mt-3 text-xs text-white/75">
            CBSE Affiliation No. {siteConfig.affiliationNo} · Est. {siteConfig.establishedYear}
          </p>
          <div className="mt-5 flex items-center gap-3">
            <a
              href={safeExternalUrl(siteConfig.facebookUrl)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/20 text-[#e2b949] transition hover:border-[#e2b949] hover:bg-white/10"
            >
              <Facebook className="h-4 w-4" />
            </a>
            <a
              href={safeExternalUrl(siteConfig.youtubeUrl)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="YouTube"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/20 text-[#e2b949] transition hover:border-[#e2b949] hover:bg-white/10"
            >
              <Youtube className="h-4 w-4" />
            </a>
          </div>
        </div>

        {/* Contact & Hours */}
        <div>
          <h3 className="font-sans text-sm font-semibold text-[#ecd07a]">
            {isHi ? 'संपर्क जानकारी' : 'Contact us'}
          </h3>
          <div className="mt-5 space-y-3.5 text-sm text-[var(--footer-muted)]">
            {siteConfig.schoolHours ? (
              <p className="flex items-center gap-3">
                <Clock className="h-4 w-4 shrink-0 text-[#d4af37]" />
                <span>{siteConfig.schoolHours}</span>
              </p>
            ) : null}
            <p className="flex items-center gap-3">
              <Phone className="h-4 w-4 shrink-0 text-[#d4af37]" />
              <a
                href={`tel:${siteConfig.phone.replace(/\s+/g, '')}`}
                className="font-mono-nums text-white/95 transition hover:text-[#e2b949]"
              >
                {siteConfig.phone}
              </a>
            </p>
            <p className="flex items-center gap-3">
              <Mail className="h-4 w-4 shrink-0 text-[#d4af37]" />
              <a
                href={`mailto:${siteConfig.email}`}
                className="break-all text-white/95 transition hover:text-[#e2b949]"
              >
                {siteConfig.email}
              </a>
            </p>
          </div>
        </div>

        {/* School Portals */}
        <div>
          <h3 className="font-sans text-sm font-semibold text-[#ecd07a]">
            {isHi ? 'स्कूल पोर्टल' : 'School portals'}
          </h3>
          <ul className="mt-5 space-y-2.5 text-sm text-white/90">
            <li>
              <button
                type="button"
                onClick={() => navigate('/admin-login', { role: 'student' })}
                className="inline-flex items-center gap-2 transition hover:text-[#e2b949]"
              >
                <ArrowRight className="h-3.5 w-3.5 text-[#d4af37]" />
                {isHi ? 'छात्र लॉगिन' : 'Student login'}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/admin-login', { role: 'teacher' })}
                className="inline-flex items-center gap-2 transition hover:text-[#e2b949]"
              >
                <ArrowRight className="h-3.5 w-3.5 text-[#d4af37]" />
                {isHi ? 'शिक्षक लॉगिन' : 'Teacher login'}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/admin-login', { role: 'admin' })}
                className="inline-flex items-center gap-2 transition hover:text-[#e2b949]"
              >
                <Shield className="h-3.5 w-3.5 text-[#d4af37]" />
                {isHi ? 'एडमिन डैशबोर्ड' : 'Admin login'}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/mandatory-disclosure')}
                className="inline-flex items-center gap-2 transition hover:text-[#e2b949]"
              >
                <ArrowRight className="h-3.5 w-3.5 text-[#d4af37]" />
                {isHi ? 'अनिवार्य प्रकटीकरण' : 'Mandatory Disclosure'}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/papers')}
                className="inline-flex items-center gap-2 transition hover:text-[#e2b949]"
              >
                <ArrowRight className="h-3.5 w-3.5 text-[#d4af37]" />
                {isHi ? 'CBSE प्रश्नपत्र एवं ई-पुस्तकें' : 'CBSE Papers & E-Books'}
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="mx-auto max-w-7xl px-4 py-5 text-center text-xs text-[var(--footer-muted)] sm:px-6 lg:px-8">
          <p>{siteConfig.footerCopyright}</p>
        </div>
      </div>
    </footer>
  );
};
