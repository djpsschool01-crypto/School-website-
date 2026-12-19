import React, { useState } from 'react';
import { ArrowLeft, MapPin, Phone, Mail, ExternalLink, Send, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { submitContactMessage } from '../services/schoolService';
import { safeExternalUrl } from '../lib/sanitize';
import type { RoutePath } from '../types/school';

interface ContactPageProps {
  navigate: (to: RoutePath) => void;
}

export const ContactPage: React.FC<ContactPageProps> = ({ navigate }) => {
  const { siteConfig, pushToast } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!name.trim() || !message.trim()) {
      setErrorMsg('Please enter your name and message.');
      return;
    }
    setSending(true);
    try {
      await submitContactMessage({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        subject: subject.trim() || 'General Inquiry',
        message: message.trim(),
      });
      setSent(true);
      setName('');
      setPhone('');
      setEmail('');
      setSubject('');
      setMessage('');
      pushToast('Message submitted to the school office.', 'success');
    } catch {
      setErrorMsg('Unable to send message right now. Please call or email us directly.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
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
          Campus Help Desk
        </p>
        <h1 className="font-display mt-2 text-4xl font-bold text-[var(--text-primary)] sm:text-5xl">
          Get in <span className="italic text-[var(--accent-gold)]">Touch</span>
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--text-secondary)]">
          We are always here to help. Reach out to us via phone, email, message, or visit our campus.
        </p>
      </header>

      <div className="mt-12 grid items-stretch gap-8 lg:grid-cols-2">
        {/* Campus Details */}
        <div className="flex flex-col justify-between gap-8 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7 sm:p-9">
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--border-accent)] text-[var(--accent-gold)]">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--accent-gold)]">
                  Campus Address
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {siteConfig.address}
                </p>
                {siteConfig.altAddress && (
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Alternate pin: {siteConfig.altAddress}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--border-accent)] text-[var(--accent-gold)]">
                <Phone className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--accent-gold)]">
                  Phone Number
                </h2>
                <a
                  href={`tel:${siteConfig.phone.replace(/\s+/g, '')}`}
                  className="font-mono-nums mt-1 inline-block text-sm text-[var(--text-secondary)] transition hover:text-[var(--accent-gold)]"
                >
                  {siteConfig.phone}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--border-accent)] text-[var(--accent-gold)]">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--accent-gold)]">
                  Email Address
                </h2>
                <div className="mt-1 flex flex-col gap-1 text-sm text-[var(--text-secondary)]">
                  <a href={`mailto:${siteConfig.email}`} className="break-all transition hover:text-[var(--accent-gold)]">
                    {siteConfig.email}
                  </a>
                  {siteConfig.altEmail && (
                    <a href={`mailto:${siteConfig.altEmail}`} className="break-all text-xs text-[var(--text-muted)] transition hover:text-[var(--accent-gold)]">
                      {siteConfig.altEmail}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-[var(--border-hairline)] pt-5">
            <a
              href={safeExternalUrl(siteConfig.mapsDirectUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-5 text-sm font-semibold text-[var(--accent-gold-contrast)] transition hover:bg-[var(--accent-gold-hover)]"
            >
              Open in Google Maps
              <ExternalLink className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={() => navigate('/admission')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border-accent)] px-5 text-sm font-medium text-[var(--accent-gold)] transition hover:bg-[var(--accent-gold-soft)]"
            >
              Admission Query
            </button>
          </div>
        </div>

        {/* Contact Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7 sm:p-9"
        >
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Send a Message
          </h2>
          <div className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cName" className="mb-1.5 block text-xs font-semibold text-[var(--accent-gold)]">
                  Your Name
                </label>
                <input
                  id="cName"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="min-h-[46px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="cPhone" className="mb-1.5 block text-xs font-semibold text-[var(--accent-gold)]">
                  Phone
                </label>
                <input
                  id="cPhone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="font-mono-nums min-h-[46px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cEmail" className="mb-1.5 block text-xs font-semibold text-[var(--accent-gold)]">
                  Email (optional)
                </label>
                <input
                  id="cEmail"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-[46px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="cSubj" className="mb-1.5 block text-xs font-semibold text-[var(--accent-gold)]">
                  Subject
                </label>
                <input
                  id="cSubj"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Fees, TC, Transport..."
                  className="min-h-[46px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="cMsg" className="mb-1.5 block text-xs font-semibold text-[var(--accent-gold)]">
                Message
              </label>
              <textarea
                id="cMsg"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your question or request..."
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
              />
            </div>

            {errorMsg && <p className="text-xs text-rose-500">{errorMsg}</p>}
            {sent && (
              <p className="flex items-center gap-2 text-xs font-medium text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
                Thank you! Your message has been recorded for the school office.
              </p>
            )}

            <button
              type="submit"
              disabled={sending}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-gold)] px-6 text-sm font-semibold text-[var(--accent-gold-contrast)] transition hover:bg-[var(--accent-gold-hover)] disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {sending ? 'Sending...' : 'Send Message'}
            </button>
          </div>
        </form>
      </div>

      {/* Embedded Map */}
      <div className="mt-10 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <iframe
          src={safeExternalUrl(siteConfig.mapsEmbedUrl, 'about:blank')}
          title="Divya Jyoti Public School Campus Map"
          loading="lazy"
          className="h-[340px] w-full border-0"
          allowFullScreen
        />
      </div>
    </div>
  );
};
