import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Calendar,
  BookOpen,
  GraduationCap,
  Shield,
  Users,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Phone,
  Mail,
  ExternalLink,
  X,
  Laptop,
  Stethoscope,
  Globe,
  ShieldCheck,
  Facebook,
  Youtube,
  Bell,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SmartImage } from '../components/SmartImage';
import { fetchNotices } from '../services/schoolService';
import { formatIndianDate, safeExternalUrl } from '../lib/sanitize';
import type { ImportantLink, NoticeRecord, RoutePath } from '../types/school';

interface HomePageProps {
  navigate: (to: RoutePath, query?: Record<string, string>) => void;
}

const LINK_ICONS: Record<ImportantLink['icon'], React.ComponentType<{ className?: string }>> = {
  graduation: GraduationCap,
  book: BookOpen,
  laptop: Laptop,
  medical: Stethoscope,
  globe: Globe,
  shield: ShieldCheck,
};

export const HomePage: React.FC<HomePageProps> = ({ navigate }) => {
  const { siteConfig, lang } = useApp();
  const isHi = lang === 'hi';
  const [heroIdx, setHeroIdx] = useState(0);
  const [awardIdx, setAwardIdx] = useState(0);
  const [awardPaused, setAwardPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [showWelcome, setShowWelcome] = useState(false);
  const [latestNotices, setLatestNotices] = useState<NoticeRecord[]>([]);
  const [noticesLoaded, setNoticesLoaded] = useState(false);

  const heroSlides = siteConfig.heroSlides.length > 0 ? siteConfig.heroSlides : [];
  const awardSlides = siteConfig.awardsSlides.length > 0 ? siteConfig.awardsSlides : [];

  useEffect(() => {
    if (heroSlides.length < 2) return;
    const timer = window.setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [heroSlides.length]);

  useEffect(() => {
    if (awardSlides.length < 2 || awardPaused) return;
    const timer = window.setInterval(() => {
      setAwardIdx((prev) => (prev + 1) % awardSlides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [awardSlides.length, awardPaused]);

  useEffect(() => {
    let mounted = true;
    void fetchNotices(4)
      .then((list) => {
        if (mounted) setLatestNotices(list);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setNoticesLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const aboutHighlight = siteConfig.aboutSections[0]?.paragraphs || [];

  return (
    <div className="bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Editorial Navy Hero with Authentic DJPS Slides & Copy */}
      <section className="relative flex min-h-[520px] items-center overflow-hidden sm:min-h-[580px]">
        <div className="absolute inset-0">
          {heroSlides.map((slide, i) => (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-1000 ${
                i === heroIdx ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <SmartImage
                src={slide.imageUrl}
                alt={slide.alt}
                loading={i === 0 ? 'eager' : 'lazy'}
                className="h-full w-full object-cover"
                fallbackLabel={siteConfig.schoolName}
              />
            </div>
          ))}
          <div className="absolute inset-0 bg-gradient-to-b from-[#0F274D]/88 via-[#12305C]/78 to-[#0F274D]/88" />
        </div>

        <div className="animate-fade-up relative z-10 mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
          <p className="max-w-2xl text-sm font-medium text-[#f2d684]">
            {isHi
              ? `CBSE संबद्धता सं. ${siteConfig.affiliationNo} · स्थापना ${siteConfig.establishedYear} · चंदौली`
              : siteConfig.heroEyebrow}
          </p>
          <h1 className="font-display mt-3 max-w-3xl text-4xl font-bold leading-[1.12] text-white sm:text-5xl lg:text-6xl">
            {isHi ? 'दिव्य ज्योति पब्लिक स्कूल' : siteConfig.heroTitle}
            <span className="mt-1 block text-[#f3dca0]">
              {isHi ? 'में आपका स्वागत है' : siteConfig.heroHighlight}
            </span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-100/95 sm:text-lg">
            {isHi
              ? 'चंदौली में मस्तिष्कों को प्रज्वलित करना और भविष्य को रोशन करना — शैक्षणिक उत्कृष्टता, चरित्र निर्माण और मूल मानवीय मूल्यों के लिए समर्पित।'
              : siteConfig.heroSubtext}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => navigate('/admission')}
              className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-md bg-[var(--accent-gold)] px-7 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-[var(--accent-gold-hover)]"
            >
              {isHi ? 'प्रवेश हेतु आवेदन करें' : siteConfig.heroCtaLabel}
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin-login')}
              className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-md border border-white/60 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:border-[#ecd07a] hover:bg-white/20"
            >
              <Shield className="h-4 w-4 text-[#ecd07a]" />
              {isHi ? 'ERP लॉगिन' : 'ERP Login'}
            </button>
            {siteConfig.welcomeBannerEnabled && siteConfig.welcomeImageUrl && (
              <button
                type="button"
                onClick={() => setShowWelcome(true)}
                className="inline-flex min-h-[44px] items-center px-3 text-sm font-medium text-[#ecd07a] underline decoration-[#ecd07a]/60 underline-offset-4 transition hover:text-white"
              >
                {isHi ? 'विद्यालय पोस्टर देखें' : 'View school poster'}
              </button>
            )}
          </div>

          {heroSlides.length > 1 && (
            <div className="mt-10 flex items-center gap-2" aria-label="Hero slide indicators">
              {heroSlides.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setHeroIdx(idx)}
                  aria-label={`Show slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === heroIdx ? 'w-8 bg-[#e2b949]' : 'w-2.5 bg-white/40 hover:bg-white/75'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Authentic DJPS Quick Facts Strip */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-[var(--border-hairline)] md:grid-cols-4 md:divide-y-0">
          {[
            { label: isHi ? 'स्थापना वर्ष' : 'Established', value: siteConfig.establishedYear },
            { label: isHi ? 'CBSE संबद्धता सं.' : 'CBSE Affiliation', value: siteConfig.affiliationNo },
            { label: isHi ? 'कक्षाएँ' : 'Academic Wings', value: 'Nursery – XII' },
            { label: isHi ? 'संकाय वर्ग' : 'Senior Streams', value: 'PCM · PCB · Com · Hum' },
          ].map((stat) => (
            <div key={stat.label} className="px-5 py-6 sm:px-7">
              <p className="text-xs font-medium text-[var(--text-muted)]">
                {stat.label}
              </p>
              <p className="font-mono-nums mt-1.5 text-lg font-bold text-[var(--text-primary)] sm:text-2xl">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Awards & Moments Photo Showcase (placed above About Our Institution, uncropped) */}
      {awardSlides.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pt-12 pb-4 sm:px-8 sm:pt-14">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[var(--accent-gold)]">
                {isHi ? 'हमारी उपलब्धियाँ' : 'Awards & moments'}
              </p>
              <h2 className="font-display mt-0.5 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
                {isHi ? 'गर्व के पल और सम्मान' : 'Honours & school highlights'}
              </h2>
            </div>
            {awardSlides.length > 1 && (
              <p className="font-mono-nums text-xs font-medium text-[var(--text-muted)]">
                {awardIdx + 1} / {awardSlides.length}
              </p>
            )}
          </div>

          <div
            className="overflow-hidden rounded-2xl border border-[var(--border-accent)]/55 bg-[var(--bg-surface)] shadow-md"
            onMouseEnter={() => setAwardPaused(true)}
            onMouseLeave={() => setAwardPaused(false)}
            onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
            onTouchEnd={(e) => {
              if (touchStartX === null || awardSlides.length < 2) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX;
              const delta = endX - touchStartX;
              if (Math.abs(delta) > 40) {
                setAwardIdx((p) =>
                  delta < 0
                    ? (p + 1) % awardSlides.length
                    : (p - 1 + awardSlides.length) % awardSlides.length
                );
              }
              setTouchStartX(null);
            }}
          >
            {/* Uncropped ambient-framed photo stage */}
            <div className="relative h-[260px] w-full overflow-hidden bg-[#0c1d3a] sm:h-[400px] lg:h-[480px]">
              {awardSlides.map((slide, idx) => (
                <div
                  key={slide.id}
                  className={`absolute inset-0 transition-opacity duration-700 ${
                    idx === awardIdx ? 'opacity-100' : 'pointer-events-none opacity-0'
                  }`}
                >
                  {/* Soft blurred matching background so any photo ratio feels seamless */}
                  <img
                    src={slide.imageUrl}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-[#0b1b36]/25" />
                  {/* Crisp uncropped main photograph */}
                  <div className="absolute inset-0 z-10 flex items-center justify-center p-1 sm:p-2">
                    <SmartImage
                      src={slide.imageUrl}
                      alt={slide.caption || `School highlight ${idx + 1}`}
                      loading="eager"
                      className="h-full w-full object-contain"
                      fallbackLabel={slide.caption}
                    />
                  </div>
                </div>
              ))}

              {awardSlides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setAwardIdx((p) => (p - 1 + awardSlides.length) % awardSlides.length)}
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[var(--navy-deep)] shadow-md transition hover:scale-105 hover:bg-white"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAwardIdx((p) => (p + 1) % awardSlides.length)}
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[var(--navy-deep)] shadow-md transition hover:scale-105 hover:bg-white"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            {/* Clean caption strip below image — never covers faces or trophies */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold leading-snug text-[var(--text-primary)] sm:text-xl">
                  {awardSlides[awardIdx]?.caption || (isHi ? 'विद्यालय सम्मान समारोह' : 'School Recognition Ceremony')}
                </p>
              </div>
              {awardSlides.length > 1 && (
                <div className="flex items-center gap-1.5" aria-label="Choose slide">
                  {awardSlides.map((slide, idx) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setAwardIdx(idx)}
                      aria-label={`Show photo ${idx + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        idx === awardIdx
                          ? 'w-7 bg-[var(--navy-deep)]'
                          : 'w-2 bg-[var(--navy-deep)]/20 hover:bg-[var(--navy-deep)]/45'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* About Our Institution (from about.html) */}
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-16">
        <div className="grid items-start gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="text-sm font-medium text-[var(--accent-gold)]">
              {isHi ? 'विद्यालय परिचय' : 'About our school'}
            </p>
            <h2 className="font-display mt-1 text-3xl font-bold text-[var(--text-primary)]">
              {isHi ? 'हमारी कहानी और मूल्य' : 'Our Story & Values'}
            </h2>
            <div className="mt-4 space-y-3.5 text-base leading-relaxed text-[var(--text-secondary)]">
              {aboutHighlight.slice(0, 2).map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
            <p className="mt-5 border-b border-[var(--border-hairline)] pb-5 text-xs font-semibold tracking-wide text-[var(--text-primary)]">
              {siteConfig.mediumBanner}
            </p>

            <h3 className="mt-6 font-sans text-sm font-semibold text-[var(--text-muted)]">
              {isHi ? 'क्या चीज़ें हमें खास बनाती हैं' : 'What students & parents rely on'}
            </h3>
            <ul className="mt-4 space-y-3">
              {siteConfig.keyFeatures.map((feat, i) => (
                <li key={i} className="flex items-start gap-3 text-[15px] leading-snug text-[var(--text-primary)]">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--navy-brand)]" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => navigate('/about')}
              className="mt-6 inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[var(--accent-gold)] hover:underline underline-offset-4"
            >
              {isHi ? 'पूरा परिचय एवं शिक्षक वर्ग देखें' : 'Read more about our school & faculty'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 shadow-sm">
              <div className="aspect-[4/3] overflow-hidden rounded-lg">
                <SmartImage
                  src={siteConfig.campusBlocks[0]?.imageUrl || heroSlides[0]?.imageUrl || ''}
                  alt={`${siteConfig.schoolName} campus building`}
                  className="h-full w-full object-cover"
                  fallbackLabel={siteConfig.schoolName}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => navigate('/gallery')}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--border-accent)]"
              >
                {isHi ? 'फोटो गैलरी' : 'Photo Gallery'}
                <ArrowRight className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/mandatory-disclosure')}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--border-accent)]"
              >
                {isHi ? 'CBSE प्रकटीकरण' : 'Mandatory Disclosure'}
                <ArrowRight className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Director Message (from index.html) */}
      <section className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="grid items-center gap-10 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-10 md:grid-cols-[240px_1fr]">
            <div className="flex flex-col items-center text-center">
              <div className="h-48 w-48 overflow-hidden rounded-full border-4 border-[var(--accent-gold)]/70 p-1 shadow-sm">
                <SmartImage
                  src={siteConfig.directorPhotoUrl}
                  alt={`${siteConfig.directorName}, Director & Principal`}
                  className="h-full w-full rounded-full object-cover"
                  objectPosition="center top"
                  fallbackLabel={siteConfig.directorName}
                />
              </div>
              <p className="mt-3 max-w-[230px] text-xs italic text-[var(--accent-gold)]">
                {siteConfig.directorVisionCaption}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-[var(--accent-gold)]">
                {isHi ? 'निदेशक / प्रधानाचार्य की ओर से' : 'From the Principal'}
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
                {siteConfig.directorHeading}
              </h2>
              <p className="mt-1 text-sm font-medium text-[var(--text-secondary)]">
                {siteConfig.directorName} ({siteConfig.directorQualification})
              </p>
              <blockquote className="font-display mt-4 border-t border-[var(--border-hairline)] pt-4 text-lg italic leading-relaxed text-[var(--text-secondary)]">
                “{siteConfig.directorMessage}”
              </blockquote>
            </div>
          </div>
        </div>
      </section>

      {/* Campus Experience 6-Card Grid (from index.html) */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-[var(--accent-gold)]">
              {isHi ? 'स्कूल जीवन' : 'Around campus'}
            </p>
            <h2 className="font-display mt-0.5 text-3xl font-bold text-[var(--text-primary)]">
              {isHi ? 'कैंपस अनुभव' : 'Life at DJPS'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/gallery')}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[var(--accent-gold)] hover:underline underline-offset-4"
          >
            {isHi ? 'पूरी गैलरी देखें' : 'Explore full gallery'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {siteConfig.campusBlocks.map((block) => (
            <button
              key={block.id}
              type="button"
              onClick={() => navigate('/gallery')}
              className="group relative h-60 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-left shadow-sm transition hover:border-[var(--border-accent)]"
            >
              <SmartImage
                src={block.imageUrl}
                alt={block.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                fallbackLabel={block.title}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F274D]/92 via-[#0F274D]/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <h3 className="font-display text-xl font-bold text-white">{block.title}</h3>
                <p className="mt-1 text-xs text-[#f0d88b]">{block.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Dedicated Role-Based ERP Portals */}
      <section className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-14">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="text-center">
            <p className="text-sm font-medium text-[var(--accent-gold)]">
              {isHi ? 'विद्यालय ERP' : 'School ERP'}
            </p>
            <h2 className="font-display mt-1 text-3xl font-bold text-[var(--text-primary)]">
              {isHi ? 'छात्र, शिक्षक एवं एडमिन लॉगिन' : 'Student, Teacher & Admin Login'}
            </h2>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              {
                role: 'student',
                title: isHi ? 'छात्र ERP पोर्टल' : 'Student Portal',
                desc: isHi
                  ? 'उपस्थिति, परीक्षा परिणाम, शुल्क रसीद, समय-सारिणी और अध्ययन सामग्री।'
                  : 'Attendance, report cards, fee receipts, timetable & study materials.',
                icon: GraduationCap,
                accent: 'bg-[#0F274D]',
              },
              {
                role: 'teacher',
                title: isHi ? 'शिक्षक एवं संकाय ERP' : 'Teacher & Faculty Portal',
                desc: isHi
                  ? 'उपस्थिति, अंक प्रविष्टि, नोटिस एवं अध्ययन सामग्री प्रबंधन।'
                  : 'Attendance, marks entry, notices, roster & study material management.',
                icon: Users,
                accent: 'bg-[#134B5F]',
              },
              {
                role: 'admin',
                title: isHi ? 'एडमिन / ओनर डैशबोर्ड' : 'Admin / Owner Dashboard',
                desc: isHi
                  ? 'ERP ID निर्माण, शुल्क, प्रवेश इनबॉक्स, प्रकटीकरण और वेबसाइट संपादन।'
                  : 'ERP IDs, fees, admissions, mandatory disclosures & live site CMS.',
                icon: Shield,
                accent: 'bg-[#B58927]',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.role}
                  type="button"
                  onClick={() => navigate('/admin-login', { role: card.role })}
                  className="group flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 text-left transition hover:border-[var(--border-accent)] hover:shadow-md"
                >
                  <div>
                    <span className={`inline-flex h-11 w-11 items-center justify-center rounded-lg text-white ${card.accent}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="font-display mt-4 text-xl font-bold text-[var(--text-primary)]">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {card.desc}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-gold)]">
                    {isHi ? 'ERP ID से लॉगिन करें' : 'Sign in with ERP ID'}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live Notice Board (strictly real Firestore Notices from djps-website-3a826) */}
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[var(--accent-gold)]">
              {isHi ? 'ताज़ा सूचनाएँ' : 'From the office'}
            </p>
            <h2 className="font-display mt-0.5 text-3xl font-bold text-[var(--text-primary)]">
              {isHi ? 'नवीनतम सूचनाएँ एवं अपडेट' : 'Latest Notices & Updates'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/updates')}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[var(--accent-gold)] hover:underline underline-offset-4"
          >
            {isHi ? 'सभी सूचनाएँ देखें' : 'View all notices'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {!noticesLoaded ? (
          <div className="grid gap-5 md:grid-cols-2">
            {[0, 1].map((n) => (
              <div key={n} className="h-36 animate-pulse rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]" />
            ))}
          </div>
        ) : latestNotices.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-10 text-center">
            <Bell className="mx-auto mb-2 h-8 w-8 text-[var(--accent-gold)]" />
            <p className="text-sm text-[var(--text-secondary)]">
              {isHi ? 'इस समय कोई नई सूचना उपलब्ध नहीं है।' : 'No new notices available right now.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {latestNotices.map((notice) => (
              <article
                key={notice.id}
                className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      {notice.category || 'Notice'}
                    </span>
                    <span className="font-mono-nums inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-gold)]">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatIndianDate(notice.timestampMs)}
                    </span>
                  </div>
                  <h3 className="font-display mt-3 text-xl font-bold leading-snug text-[var(--text-primary)]">
                    {notice.title}
                  </h3>
                  <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {notice.description}
                  </p>
                </div>
                {notice.link && (
                  <a
                    href={safeExternalUrl(notice.link)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-gold)] hover:underline"
                  >
                    View Document / Link <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Important Links & Academic Resources (from index.html + CBSE/Papers/Ebook/DigiLocker/Pariksha) */}
      <section className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-14">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="text-center">
            <p className="text-sm font-medium text-[var(--accent-gold)]">
              {isHi ? 'छात्र एवं अभिभावक हेतु' : 'For students & parents'}
            </p>
            <h2 className="font-display mt-1 text-3xl font-bold text-[var(--text-primary)]">
              {isHi ? 'महत्वपूर्ण लिंक और अध्ययन सामग्री' : 'Helpful Links & Study Resources'}
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            {siteConfig.importantLinks.map((item) => {
              const Icon = LINK_ICONS[item.icon] || Globe;
              return (
                <a
                  key={item.id}
                  href={safeExternalUrl(item.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-5 text-center transition hover:border-[var(--border-accent)]"
                >
                  <Icon className="h-6 w-6 text-[var(--navy-brand)] transition-transform duration-200 group-hover:scale-110" />
                  <span className="text-sm font-semibold text-[var(--text-primary)]">{item.label}</span>
                </a>
              );
            })}
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { title: 'CBSE Previous Year Papers', sub: 'Class X & XII (2015–2026)', path: '/papers' as RoutePath },
              { title: 'CBSE Curricular', sub: 'IX–X & XI–XII (2023–2027)', path: '/curricular' as RoutePath },
              { title: 'NCERT E-Books', sub: 'Classes 5–12 PDF Library', path: '/ebook' as RoutePath },
              { title: 'DigiLocker Portal', sub: 'Digital CBSE Documents', path: '/digilocker' as RoutePath },
              { title: 'Pariksha Sangam', sub: 'CBSE Exam Portal', path: '/pariksha' as RoutePath },
              { title: 'Mandatory Disclosure', sub: 'Official Public Documents', path: '/mandatory-disclosure' as RoutePath },
            ].map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className="flex min-h-[64px] items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-left transition hover:border-[var(--border-accent)]"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</p>
                  <p className="text-xs text-[var(--text-muted)]">{item.sub}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Contact & Campus Map (from index.html & contact.html) */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="grid items-stretch gap-7 lg:grid-cols-2">
          <div className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7">
            <div className="space-y-4">
              <p className="text-sm font-medium text-[var(--accent-gold)]">
                {isHi ? 'हमसे मिलें' : 'Visit our campus'}
              </p>
              <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                {isHi ? 'संपर्क करें' : 'Get in touch'}
              </h2>
              <p className="flex items-start gap-3 text-sm text-[var(--text-secondary)]">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                <span>{siteConfig.address}</span>
              </p>
              <p className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
                <Phone className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                <a href={`tel:${siteConfig.phone.replace(/\s+/g, '')}`} className="font-mono-nums hover:text-[var(--accent-gold)]">
                  {siteConfig.phone}
                </a>
              </p>
              <p className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
                <Mail className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                <a href={`mailto:${siteConfig.email}`} className="break-all hover:text-[var(--accent-gold)]">
                  {siteConfig.email}
                </a>
              </p>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-5">
              <div className="flex items-center gap-2">
                <a
                  href={safeExternalUrl(siteConfig.facebookUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--navy-brand)] transition hover:border-[var(--border-accent)]"
                >
                  <Facebook className="h-4 w-4" />
                </a>
                <a
                  href={safeExternalUrl(siteConfig.youtubeUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--navy-brand)] transition hover:border-[var(--border-accent)]"
                >
                  <Youtube className="h-4 w-4" />
                </a>
              </div>
              <a
                href={safeExternalUrl(siteConfig.mapsDirectUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-gold)] hover:underline underline-offset-4"
              >
                Open in Google Maps
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="min-h-[280px] overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <iframe
              src={safeExternalUrl(siteConfig.mapsEmbedUrl, 'about:blank')}
              title="Divya Jyoti Public School location map"
              loading="lazy"
              className="h-full min-h-[280px] w-full border-0"
              allowFullScreen
            />
          </div>
        </div>
      </section>

      {/* On-demand School Poster Modal */}
      {showWelcome && (
        <div
          className="fixed inset-0 z-[1150] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShowWelcome(false)}
          role="dialog"
          aria-modal="true"
          aria-label="School announcement poster"
        >
          <div
            className="animate-fade-up relative w-full max-w-md overflow-hidden rounded-xl border border-[var(--accent-gold)] bg-[var(--bg-surface)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowWelcome(false)}
              aria-label="Close poster"
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--navy-deep)] text-white transition hover:bg-[var(--accent-gold)]"
            >
              <X className="h-4 w-4" />
            </button>
            <SmartImage
              src={siteConfig.welcomeImageUrl}
              alt="Welcome to Divya Jyoti Public School"
              className="max-h-[75vh] w-full object-contain"
              fallbackLabel={siteConfig.schoolName}
            />
            {siteConfig.welcomeCaption && (
              <p className="border-t border-[var(--border-hairline)] px-4 py-3 text-center text-xs text-[var(--text-secondary)]">
                {siteConfig.welcomeCaption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
