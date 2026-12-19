import React, { useState, useEffect } from 'react';
import {
  Menu,
  X,
  Home,
  BookOpen,
  Images,
  Bell,
  FileSignature,
  FileText,
  BookOpenCheck,
  Book,
  CloudDownload,
  Laptop,
  Globe,
  Phone,
  Bot,
  Shield,
  Share2,
  LayoutDashboard,
  GraduationCap,
  Languages,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { RoutePath } from '../types/school';

interface NavbarProps {
  route: RoutePath;
  navigate: (to: RoutePath, query?: Record<string, string>) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ route, navigate }) => {
  const { siteConfig, firebaseUser, lang, toggleLang, pushToast } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isHi = lang === 'hi';

  const PRIMARY_LINKS: { label: string; path: RoutePath }[] = isHi
    ? [
        { label: 'होम', path: '/' },
        { label: 'परिचय', path: '/about' },
        { label: 'शैक्षणिक', path: '/papers' },
        { label: 'गैलरी', path: '/gallery' },
        { label: 'सूचनाएँ', path: '/updates' },
        { label: 'संपर्क', path: '/contact' },
      ]
    : [
        { label: 'Home', path: '/' },
        { label: 'About', path: '/about' },
        { label: 'Academics', path: '/papers' },
        { label: 'Gallery', path: '/gallery' },
        { label: 'Notices', path: '/updates' },
        { label: 'Contact', path: '/contact' },
      ];

  useEffect(() => {
    setDrawerOpen(false);
  }, [route]);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  const handleShare = async () => {
    const shareUrl = siteConfig.domain || window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: siteConfig.schoolName,
          text: `${siteConfig.schoolName} — ${siteConfig.tagline}`,
          url: shareUrl,
        });
      } catch {
        // user cancelled share
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        pushToast(isHi ? 'वेबसाइट लिंक कॉपी हो गया।' : 'Website link copied to clipboard.', 'success');
      } catch {
        pushToast(`Share link: ${shareUrl}`, 'info');
      }
    }
  };

  const drawerLinks: { label: string; path: RoutePath; icon: React.ComponentType<{ className?: string }> }[] = [
    { label: isHi ? 'होम' : 'Home', path: '/', icon: Home },
    { label: isHi ? 'विद्यालय परिचय' : 'About Legacy', path: '/about', icon: BookOpen },
    { label: isHi ? 'फोटो गैलरी' : 'Photo Gallery', path: '/gallery', icon: Images },
    { label: isHi ? 'सूचनाएँ एवं अपडेट' : 'Notices & Updates', path: '/updates', icon: Bell },
    { label: isHi ? 'प्रवेश आवेदन' : 'Admission Query', path: '/admission', icon: BookOpenCheck },
    { label: isHi ? 'अनिवार्य प्रकटीकरण' : 'Mandatory Disclosure', path: '/mandatory-disclosure', icon: FileSignature },
    { label: isHi ? 'CBSE प्रश्नपत्र' : 'CBSE Papers', path: '/papers', icon: FileText },
    { label: isHi ? 'CBSE पाठ्यक्रम' : 'CBSE Curricular', path: '/curricular', icon: BookOpen },
    { label: isHi ? 'NCERT ई-पुस्तकें' : 'NCERT E-Books', path: '/ebook', icon: Book },
    { label: 'DigiLocker', path: '/digilocker', icon: CloudDownload },
    { label: 'Pariksha Sangam', path: '/pariksha', icon: Laptop },
    { label: 'CBSE Official', path: '/cbse', icon: Globe },
    { label: isHi ? 'DJPS बॉट' : 'DJPS Bot', path: '/djps-bot', icon: Bot },
    { label: isHi ? 'संपर्क करें' : 'Contact Us', path: '/contact', icon: Phone },
  ];

  const isAcademicActive =
    route === '/papers' ||
    route === '/curricular' ||
    route === '/ebook' ||
    route === '/digilocker' ||
    route === '/pariksha' ||
    route === '/cbse';

  return (
    <>
      {/* Main Sticky Crisp Header */}
      <header className="sticky top-0 z-[900] border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Crest + Serif Wordmark */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex min-w-0 shrink-0 items-center gap-3 text-left transition hover:opacity-90"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[var(--navy-deep)] text-[#e2b949] shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="font-display truncate text-base font-bold tracking-tight text-[var(--text-primary)] sm:text-xl">
              {siteConfig.shortName}
            </span>
          </button>

          {/* Desktop Single-Line Links */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-6 lg:flex">
            {PRIMARY_LINKS.map((item) => {
              const active =
                item.path === '/papers' ? isAcademicActive : route === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className={`relative shrink-0 whitespace-nowrap py-1 text-sm font-medium transition-colors ${
                    active
                      ? 'text-[var(--accent-gold)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute inset-x-0 -bottom-0.5 h-0.5 bg-[var(--accent-gold)] transition-transform duration-200 ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={isHi ? 'Switch to English' : 'हिन्दी में पढ़ें'}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[var(--border-hairline)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-accent)] hover:text-[var(--text-primary)]"
            >
              <Languages className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
              <span>{isHi ? 'EN' : 'हिन्दी'}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate(firebaseUser ? '/dashboard' : '/admin-login')}
              className="hidden min-h-[40px] shrink-0 whitespace-nowrap items-center gap-2 rounded-md bg-[var(--navy-deep)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--navy-brand)] sm:inline-flex"
            >
              {firebaseUser ? (
                <>
                  <LayoutDashboard className="h-3.5 w-3.5 text-[#e2b949]" />
                  {isHi ? 'डैशबोर्ड' : 'Dashboard'}
                </>
              ) : (
                <>
                  <Shield className="h-3.5 w-3.5 text-[#e2b949]" />
                  {isHi ? 'ERP लॉगिन' : 'ERP Login'}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open full school menu"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition hover:border-[var(--border-accent)]"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Slide-over Directory Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-[1100] bg-black/55 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="School navigation menu"
        >
          <aside
            className="ml-auto flex h-full w-full max-w-[310px] flex-col border-l border-[var(--border-accent)] bg-[var(--bg-surface)] px-5 py-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[var(--navy-deep)] text-[#e2b949]">
                  <GraduationCap className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-display text-sm font-bold leading-tight text-[var(--text-primary)]">
                    {siteConfig.shortName}
                  </p>
                  <p className="text-[11px] text-[var(--accent-gold)]">
                    CBSE #{siteConfig.affiliationNo}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-primary)] transition hover:border-[var(--border-accent)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Quick Separate ERP Role Logins */}
            <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-lg bg-[var(--bg-elevated)] p-1.5">
              {[
                { label: isHi ? 'छात्र' : 'Student', role: 'student' },
                { label: isHi ? 'शिक्षक' : 'Teacher', role: 'teacher' },
                { label: isHi ? 'एडमिन' : 'Admin', role: 'admin' },
              ].map((r) => (
                <button
                  key={r.role}
                  type="button"
                  onClick={() => {
                    navigate(firebaseUser ? '/dashboard' : '/admin-login', { role: r.role });
                    setDrawerOpen(false);
                  }}
                  className="min-h-[34px] rounded-md bg-[var(--bg-surface)] px-1 text-[11px] font-semibold text-[var(--text-primary)] shadow-sm transition hover:bg-[var(--navy-deep)] hover:text-white"
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto pr-1">
              <div className="flex flex-col gap-0.5">
                {drawerLinks.map((item) => {
                  const Icon = item.icon;
                  const active = route === item.path;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        navigate(item.path);
                        setDrawerOpen(false);
                      }}
                      className={`flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${
                        active
                          ? 'bg-[var(--accent-gold-soft)] font-semibold text-[var(--accent-gold)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2 border-t border-[var(--border-hairline)] pt-4">
              <button
                type="button"
                onClick={handleShare}
                aria-label="Share website"
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-md border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-accent)]"
              >
                <Share2 className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                {isHi ? 'वेबसाइट शेयर करें' : 'Share Website'}
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate(firebaseUser ? '/dashboard' : '/admin-login');
                  setDrawerOpen(false);
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[var(--accent-gold)] px-4 text-sm font-semibold text-white transition hover:bg-[var(--accent-gold-hover)]"
              >
                <Shield className="h-4 w-4" />
                {firebaseUser ? (isHi ? 'डैशबोर्ड खोलें' : 'Open ERP Dashboard') : (isHi ? 'ERP पोर्टल लॉगिन' : 'ERP Portal Login')}
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
