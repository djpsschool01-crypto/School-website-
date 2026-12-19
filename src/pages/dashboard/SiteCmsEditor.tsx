import React, { useState, useEffect } from 'react';
import { Save, RotateCcw, Plus, Trash2, Download, Loader2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DEFAULT_SITE_CONFIG } from '../../data/defaultSiteData';
import { saveSiteConfig } from '../../services/schoolService';
import { humanizeFirestoreError } from '../../lib/firebase';
import { downloadJson, isValidHttpUrl, makeId } from '../../lib/sanitize';
import type { SiteConfig, ImportantLink } from '../../types/school';

type CmsSection = 'brand' | 'hero' | 'director' | 'about' | 'campus' | 'contact' | 'theme';

export const SiteCmsEditor: React.FC = () => {
  const { siteConfig, setSiteConfigLocal, academics, galleryItems, facultyList, pushToast } = useApp();
  const [draft, setDraft] = useState<SiteConfig>(siteConfig);
  const [section, setSection] = useState<CmsSection>('brand');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(siteConfig);
  }, [siteConfig]);

  const updateField = <K extends keyof SiteConfig>(key: K, value: SiteConfig[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    if (!isValidHttpUrl(draft.directorPhotoUrl) || !isValidHttpUrl(draft.welcomeImageUrl)) {
      pushToast('Please use valid https:// or http:// image URLs.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveSiteConfig(draft);
      setSiteConfigLocal(draft);
      pushToast('Website content saved live to Firebase!', 'success');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setDraft(DEFAULT_SITE_CONFIG);
    pushToast('Loaded default DJPS content into editor. Click Save to publish.', 'info');
  };

  const handleExport = () => {
    downloadJson(`djps-site-config-${new Date().toISOString().slice(0, 10)}.json`, {
      siteConfig: draft,
      academics,
      galleryItems,
      facultyList,
    });
    pushToast('Downloaded JSON snapshot for GitHub repository.', 'success');
  };

  const tabs: { id: CmsSection; label: string }[] = [
    { id: 'brand', label: 'Identity & Toggles' },
    { id: 'hero', label: 'Hero & Awards' },
    { id: 'director', label: 'Director Message' },
    { id: 'about', label: 'About Legacy' },
    { id: 'campus', label: 'Campus & Links' },
    { id: 'contact', label: 'Contact & Maps' },
    { id: 'theme', label: 'Theme Colors' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Website Editor
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Edit every section of the public DJPS website live via Firestore (<span className="font-mono-nums">SiteConfig/main</span>).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-accent)]"
          >
            <Download className="h-4 w-4 text-[var(--accent-gold)]" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-accent)]"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-5 text-xs font-semibold text-[var(--accent-gold-contrast)] transition hover:bg-[var(--accent-gold-hover)] disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Saving...' : 'Save Live'}
          </button>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSection(t.id)}
            className={`min-h-[38px] whitespace-nowrap rounded-md px-3.5 text-xs font-medium transition ${
              section === t.id
                ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-contrast)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        {section === 'brand' && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="School Full Name" value={draft.schoolName} onChange={(v) => updateField('schoolName', v)} />
            <Field label="Short Brand Wordmark" value={draft.shortName} onChange={(v) => updateField('shortName', v)} />
            <Field label="Top Bar Label" value={draft.sessionLabel || ''} onChange={(v) => updateField('sessionLabel', v)} />
            <Field label="School Hours (optional)" value={draft.schoolHours || ''} onChange={(v) => updateField('schoolHours', v)} />
            <Field label="Affiliation Number" value={draft.affiliationNo} onChange={(v) => updateField('affiliationNo', v)} />
            <Field label="Established Year" value={draft.establishedYear} onChange={(v) => updateField('establishedYear', v)} />
            <div className="sm:col-span-2">
              <Field label="Medium / Level Banner" value={draft.mediumBanner || ''} onChange={(v) => updateField('mediumBanner', v)} />
            </div>
            <div className="sm:col-span-2">
              <Field label="Tagline" value={draft.tagline} onChange={(v) => updateField('tagline', v)} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[var(--accent-gold)]">Key Features (one per line)</label>
              <textarea
                rows={4}
                value={(draft.keyFeatures || []).join('\n')}
                onChange={(e) =>
                  updateField(
                    'keyFeatures',
                    e.target.value.split('\n').map((x) => x.trim()).filter(Boolean)
                  )
                }
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div className="sm:col-span-2">
              <Field label="Footer Copyright" value={draft.footerCopyright} onChange={(v) => updateField('footerCopyright', v)} />
            </div>
            <div className="sm:col-span-2">
              <Field label="Welcome Poster Image URL" value={draft.welcomeImageUrl} onChange={(v) => updateField('welcomeImageUrl', v)} />
            </div>
            <div className="sm:col-span-2">
              <Field label="Welcome Poster Caption" value={draft.welcomeCaption} onChange={(v) => updateField('welcomeCaption', v)} />
            </div>
            <label className="flex min-h-[44px] items-center gap-3 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={draft.welcomeBannerEnabled}
                onChange={(e) => updateField('welcomeBannerEnabled', e.target.checked)}
                className="h-4 w-4 accent-[#D4AF37]"
              />
              Show "View School Poster" button on Home
            </label>
            <label className="flex min-h-[44px] items-center gap-3 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={draft.jarvisEnabled}
                onChange={(e) => updateField('jarvisEnabled', e.target.checked)}
                className="h-4 w-4 accent-[#D4AF37]"
              />
              Show Floating DJPS Bot Button
            </label>
            <div className="sm:col-span-2">
              <Field label="DJPS Bot URL" value={draft.jarvisUrl} onChange={(v) => updateField('jarvisUrl', v)} />
            </div>
          </div>
        )}

        {section === 'hero' && (
          <div className="space-y-8">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Hero Eyebrow (Uppercase)" value={draft.heroEyebrow || ''} onChange={(v) => updateField('heroEyebrow', v)} />
              </div>
              <Field label="Hero Lead Heading" value={draft.heroTitle} onChange={(v) => updateField('heroTitle', v)} />
              <Field label="Hero Second Line" value={draft.heroHighlight} onChange={(v) => updateField('heroHighlight', v)} />
              <div className="sm:col-span-2">
                <Field label="Hero Subtext" value={draft.heroSubtext} onChange={(v) => updateField('heroSubtext', v)} />
              </div>
              <Field label="Primary CTA Button Label" value={draft.heroCtaLabel} onChange={(v) => updateField('heroCtaLabel', v)} />
            </div>

            <div className="border-t border-[var(--border-hairline)] pt-6">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  Hero Slides ({draft.heroSlides.length})
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    updateField('heroSlides', [
                      ...draft.heroSlides,
                      { id: makeId('hero'), imageUrl: '', alt: 'Campus slide' },
                    ])
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-accent)] px-3 text-xs font-medium text-[var(--accent-gold)]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Slide
                </button>
              </div>
              <div className="space-y-3">
                {draft.heroSlides.map((slide, i) => (
                  <div key={slide.id} className="grid items-end gap-3 rounded-lg border border-[var(--border-hairline)] p-3 sm:grid-cols-[1fr_200px_auto]">
                    <Field
                      label={`Slide ${i + 1} Image URL`}
                      value={slide.imageUrl}
                      onChange={(v) => {
                        const next = [...draft.heroSlides];
                        next[i] = { ...slide, imageUrl: v };
                        updateField('heroSlides', next);
                      }}
                    />
                    <Field
                      label="Alt Description"
                      value={slide.alt}
                      onChange={(v) => {
                        const next = [...draft.heroSlides];
                        next[i] = { ...slide, alt: v };
                        updateField('heroSlides', next);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => updateField('heroSlides', draft.heroSlides.filter((s) => s.id !== slide.id))}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-rose-500/35 text-rose-500 hover:bg-rose-500/10"
                      aria-label="Remove slide"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-[var(--border-hairline)] pt-6">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  Awards Slider ({draft.awardsSlides.length})
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    updateField('awardsSlides', [
                      ...draft.awardsSlides,
                      { id: makeId('awd'), imageUrl: '', caption: 'Award Recognition' },
                    ])
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-accent)] px-3 text-xs font-medium text-[var(--accent-gold)]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Award
                </button>
              </div>
              <div className="space-y-3">
                {draft.awardsSlides.map((slide, i) => (
                  <div key={slide.id} className="grid items-end gap-3 rounded-lg border border-[var(--border-hairline)] p-3 sm:grid-cols-[1fr_220px_auto]">
                    <Field
                      label={`Award ${i + 1} Image URL`}
                      value={slide.imageUrl}
                      onChange={(v) => {
                        const next = [...draft.awardsSlides];
                        next[i] = { ...slide, imageUrl: v };
                        updateField('awardsSlides', next);
                      }}
                    />
                    <Field
                      label="Caption"
                      value={slide.caption}
                      onChange={(v) => {
                        const next = [...draft.awardsSlides];
                        next[i] = { ...slide, caption: v };
                        updateField('awardsSlides', next);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => updateField('awardsSlides', draft.awardsSlides.filter((s) => s.id !== slide.id))}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-rose-500/35 text-rose-500 hover:bg-rose-500/10"
                      aria-label="Remove award"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === 'director' && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Section Heading" value={draft.directorHeading} onChange={(v) => updateField('directorHeading', v)} />
            <Field label="Director Name" value={draft.directorName} onChange={(v) => updateField('directorName', v)} />
            <Field label="Qualification" value={draft.directorQualification} onChange={(v) => updateField('directorQualification', v)} />
            <Field label="Director Photo URL" value={draft.directorPhotoUrl} onChange={(v) => updateField('directorPhotoUrl', v)} />
            <div className="sm:col-span-2">
              <Field label="Vision Caption" value={draft.directorVisionCaption} onChange={(v) => updateField('directorVisionCaption', v)} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[var(--accent-gold)]">Director Message</label>
              <textarea
                rows={4}
                value={draft.directorMessage}
                onChange={(e) => updateField('directorMessage', e.target.value)}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
              />
            </div>
          </div>
        )}

        {section === 'about' && (
          <div className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="About Title" value={draft.aboutHeroTitle} onChange={(v) => updateField('aboutHeroTitle', v)} />
              <Field label="About Highlight" value={draft.aboutHeroHighlight} onChange={(v) => updateField('aboutHeroHighlight', v)} />
              <div className="sm:col-span-2">
                <Field label="About Hero Subtext" value={draft.aboutHeroSubtext} onChange={(v) => updateField('aboutHeroSubtext', v)} />
              </div>
            </div>
            {draft.aboutSections.map((sec, i) => (
              <div key={sec.id} className="space-y-3 rounded-lg border border-[var(--border-hairline)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-nums text-xs text-[var(--accent-gold)]">Section 0{i + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateField('aboutSections', draft.aboutSections.filter((s) => s.id !== sec.id))
                    }
                    className="text-xs text-rose-500 hover:underline"
                  >
                    Remove
                  </button>
                </div>
                <Field
                  label="Title"
                  value={sec.title}
                  onChange={(v) => {
                    const next = [...draft.aboutSections];
                    next[i] = { ...sec, title: v };
                    updateField('aboutSections', next);
                  }}
                />
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--accent-gold)]">
                    Paragraphs (separate with a blank line)
                  </label>
                  <textarea
                    rows={4}
                    value={sec.paragraphs.join('\n\n')}
                    onChange={(e) => {
                      const next = [...draft.aboutSections];
                      next[i] = {
                        ...sec,
                        paragraphs: e.target.value.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean),
                      };
                      updateField('aboutSections', next);
                    }}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field
                    label="Optional Pull Quote"
                    value={sec.quote || ''}
                    onChange={(v) => {
                      const next = [...draft.aboutSections];
                      next[i] = { ...sec, quote: v };
                      updateField('aboutSections', next);
                    }}
                  />
                  <Field
                    label="Quote Author"
                    value={sec.quoteAuthor || ''}
                    onChange={(v) => {
                      const next = [...draft.aboutSections];
                      next[i] = { ...sec, quoteAuthor: v };
                      updateField('aboutSections', next);
                    }}
                  />
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                updateField('aboutSections', [
                  ...draft.aboutSections,
                  { id: makeId('abt'), title: 'New Section', paragraphs: ['Write section details here.'] },
                ])
              }
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-accent)] px-4 text-xs font-semibold text-[var(--accent-gold)]"
            >
              <Plus className="h-4 w-4" /> Add About Section
            </button>
          </div>
        )}

        {section === 'campus' && (
          <div className="space-y-8">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  Campus Experience Cards
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    updateField('campusBlocks', [
                      ...draft.campusBlocks,
                      { id: makeId('cmp'), title: 'New Block', subtitle: 'Facility details.', imageUrl: '' },
                    ])
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-accent)] px-3 text-xs font-medium text-[var(--accent-gold)]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Block
                </button>
              </div>
              <div className="space-y-3">
                {draft.campusBlocks.map((b, i) => (
                  <div key={b.id} className="grid items-end gap-3 rounded-lg border border-[var(--border-hairline)] p-3 sm:grid-cols-[160px_1fr_1fr_auto]">
                    <Field
                      label="Title"
                      value={b.title}
                      onChange={(v) => {
                        const next = [...draft.campusBlocks];
                        next[i] = { ...b, title: v };
                        updateField('campusBlocks', next);
                      }}
                    />
                    <Field
                      label="Subtitle"
                      value={b.subtitle}
                      onChange={(v) => {
                        const next = [...draft.campusBlocks];
                        next[i] = { ...b, subtitle: v };
                        updateField('campusBlocks', next);
                      }}
                    />
                    <Field
                      label="Image URL"
                      value={b.imageUrl}
                      onChange={(v) => {
                        const next = [...draft.campusBlocks];
                        next[i] = { ...b, imageUrl: v };
                        updateField('campusBlocks', next);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => updateField('campusBlocks', draft.campusBlocks.filter((c) => c.id !== b.id))}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-rose-500/35 text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-[var(--border-hairline)] pt-6">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  Important External Links
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    updateField('importantLinks', [
                      ...draft.importantLinks,
                      { id: makeId('lnk'), label: 'New Portal', url: 'https://', icon: 'globe' },
                    ])
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-accent)] px-3 text-xs font-medium text-[var(--accent-gold)]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Link
                </button>
              </div>
              <div className="space-y-3">
                {draft.importantLinks.map((lnk, i) => (
                  <div key={lnk.id} className="grid items-end gap-3 rounded-lg border border-[var(--border-hairline)] p-3 sm:grid-cols-[160px_1fr_130px_auto]">
                    <Field
                      label="Label"
                      value={lnk.label}
                      onChange={(v) => {
                        const next = [...draft.importantLinks];
                        next[i] = { ...lnk, label: v };
                        updateField('importantLinks', next);
                      }}
                    />
                    <Field
                      label="URL"
                      value={lnk.url}
                      onChange={(v) => {
                        const next = [...draft.importantLinks];
                        next[i] = { ...lnk, url: v };
                        updateField('importantLinks', next);
                      }}
                    />
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[var(--accent-gold)]">Icon</label>
                      <select
                        value={lnk.icon}
                        onChange={(e) => {
                          const next = [...draft.importantLinks];
                          next[i] = { ...lnk, icon: e.target.value as ImportantLink['icon'] };
                          updateField('importantLinks', next);
                        }}
                        className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                      >
                        <option value="graduation">Cap</option>
                        <option value="book">Book</option>
                        <option value="laptop">Laptop</option>
                        <option value="medical">Medical</option>
                        <option value="globe">Globe</option>
                        <option value="shield">Shield</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateField('importantLinks', draft.importantLinks.filter((x) => x.id !== lnk.id))}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-rose-500/35 text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === 'contact' && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Primary Address" value={draft.address} onChange={(v) => updateField('address', v)} />
            </div>
            <div className="sm:col-span-2">
              <Field label="Alternate Address / Plus Code" value={draft.altAddress} onChange={(v) => updateField('altAddress', v)} />
            </div>
            <Field label="Phone Display" value={draft.phone} onChange={(v) => updateField('phone', v)} />
            <Field label="WhatsApp Number (digits only)" value={draft.whatsappNumber} onChange={(v) => updateField('whatsappNumber', v)} />
            <Field label="Primary Email" value={draft.email} onChange={(v) => updateField('email', v)} />
            <Field label="Alternate Email" value={draft.altEmail} onChange={(v) => updateField('altEmail', v)} />
            <Field label="Facebook URL" value={draft.facebookUrl} onChange={(v) => updateField('facebookUrl', v)} />
            <Field label="YouTube URL" value={draft.youtubeUrl} onChange={(v) => updateField('youtubeUrl', v)} />
            <div className="sm:col-span-2">
              <Field label="Google Maps Embed URL" value={draft.mapsEmbedUrl} onChange={(v) => updateField('mapsEmbedUrl', v)} />
            </div>
            <div className="sm:col-span-2">
              <Field label="Google Maps Direct Share URL" value={draft.mapsDirectUrl} onChange={(v) => updateField('mapsDirectUrl', v)} />
            </div>
          </div>
        )}

        {section === 'theme' && (
          <div className="space-y-5">
            <p className="text-sm text-[var(--text-secondary)]">
              Single unified Navy, Brass Gold &amp; Warm Cream palette across the entire website and ERP dashboard. Click <strong>Save Live</strong> to publish.
            </p>
            <div className="grid gap-5 sm:grid-cols-3">
              {[
                { key: 'navyDeep' as const, label: 'Brand Navy (Top Bar / Footer)' },
                { key: 'accentGold' as const, label: 'Accent Brass Gold' },
                { key: 'accentGoldHover' as const, label: 'Accent Gold Hover' },
              ].map((item) => (
                <div key={item.key} className="rounded-lg border border-[var(--border-hairline)] p-4">
                  <label className="mb-2 block text-xs font-medium text-[var(--text-secondary)]">
                    {item.label}
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={draft.theme[item.key]}
                      onChange={(e) => {
                        const nextTheme = { ...draft.theme, [item.key]: e.target.value };
                        const next = { ...draft, theme: nextTheme };
                        setDraft(next);
                        setSiteConfigLocal(next);
                      }}
                      className="h-10 w-12 cursor-pointer rounded border border-[var(--border-hairline)] bg-transparent"
                    />
                    <input
                      type="text"
                      value={draft.theme[item.key]}
                      onChange={(e) => {
                        const nextTheme = { ...draft.theme, [item.key]: e.target.value };
                        const next = { ...draft, theme: nextTheme };
                        setDraft(next);
                        setSiteConfigLocal(next);
                      }}
                      className="font-mono-nums min-h-[40px] flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const Field: React.FC<{ label: string; value: string; onChange: (v: string) => void }> = ({
  label,
  value,
  onChange,
}) => (
  <div>
    <label className="mb-1.5 block text-xs font-medium text-[var(--accent-gold)]">{label}</label>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
    />
  </div>
);
