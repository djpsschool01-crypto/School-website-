import React, { useState } from 'react';
import { ArrowLeft, MessageCircle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CLASS_LIST, NEXT_CLASS_MAP } from '../data/defaultSiteData';
import { submitAdmissionInquiry } from '../services/schoolService';
import type { RoutePath } from '../types/school';

interface AdmissionPageProps {
  navigate: (to: RoutePath) => void;
}

const PASSING_YEARS = ['2026', '2025', '2024', '2023', '2022', '2021', '2020'];

export const AdmissionPage: React.FC<AdmissionPageProps> = ({ navigate }) => {
  const { siteConfig, pushToast } = useApp();
  const [studentName, setStudentName] = useState('');
  const [prevClass, setPrevClass] = useState('');
  const [targetClass, setTargetClass] = useState('');
  const [passingYear, setPassingYear] = useState('2026');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedUrl, setSubmittedUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handlePrevChange = (value: string) => {
    setPrevClass(value);
    if (NEXT_CLASS_MAP[value]) {
      setTargetClass(NEXT_CLASS_MAP[value]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const digits = phone.replace(/\D/g, '');
    if (studentName.trim().length < 2) {
      setErrorMsg('Please enter the student full name.');
      return;
    }
    if (!prevClass || !targetClass || !passingYear) {
      setErrorMsg('Please select previous class, target class, and passing year.');
      return;
    }
    if (digits.length < 10) {
      setErrorMsg('Please enter a valid 10-digit contact phone number.');
      return;
    }

    setSubmitting(true);
    try {
      await submitAdmissionInquiry({
        studentName: studentName.trim(),
        prevClass,
        targetClass,
        passingYear,
        phone: phone.trim(),
      });
    } catch {
      // Proceed cleanly to WhatsApp even if Firestore write rules reject public inserts
    }

    const msg = `*New Admission Query*%0A%0A*Name:* ${encodeURIComponent(
      studentName.trim()
    )}%0A*Phone:* ${encodeURIComponent(phone.trim())}%0A*Passed:* ${encodeURIComponent(
      prevClass
    )} (Year: ${encodeURIComponent(passingYear)})%0A*Admission Required For:* ${encodeURIComponent(
      targetClass
    )}`;
    const waNumber = siteConfig.whatsappNumber || '919935456145';
    const url = `https://wa.me/${waNumber}?text=${msg}`;
    setSubmittedUrl(url);
    setSubmitting(false);
    pushToast('Admission inquiry ready for WhatsApp Desk.', 'success');
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <button
        type="button"
        onClick={() => navigate('/')}
        className="mb-8 inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-[var(--accent-gold)] transition hover:underline underline-offset-4"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </button>

      <div className="rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-6 sm:p-10">
        <div className="text-center">
          <p className="text-xs font-medium tracking-[0.16em] text-[var(--accent-gold)]">
            {siteConfig.schoolName} · Admissions
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
            Admission <span className="text-[var(--accent-gold)]">Query</span>
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-secondary)]">
            Submit student details to log your inquiry and connect directly with our WhatsApp Admissions Desk.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="admName" className="mb-2 block text-xs font-semibold text-[var(--accent-gold)]">
              Student Full Name
            </label>
            <input
              id="admName"
              type="text"
              required
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Enter student full name"
              className="min-h-[48px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-gold)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admPrev" className="mb-2 block text-xs font-semibold text-[var(--accent-gold)]">
              Previous Class
            </label>
            <select
              id="admPrev"
              required
              value={prevClass}
              onChange={(e) => handlePrevChange(e.target.value)}
              className="min-h-[48px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
            >
              <option value="" disabled>
                Select passed class
              </option>
              <option value="Fresher">None / Fresher</option>
              {CLASS_LIST.filter((c) => c !== 'Class 10' && c !== 'Class 12').map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="admNext" className="mb-2 block text-xs font-semibold text-[var(--accent-gold)]">
              Admission Required For
            </label>
            <select
              id="admNext"
              required
              value={targetClass}
              onChange={(e) => setTargetClass(e.target.value)}
              className="min-h-[48px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
            >
              <option value="" disabled>
                Auto-selected next class
              </option>
              {CLASS_LIST.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="admYear" className="mb-2 block text-xs font-semibold text-[var(--accent-gold)]">
              Year of Passing
            </label>
            <select
              id="admYear"
              required
              value={passingYear}
              onChange={(e) => setPassingYear(e.target.value)}
              className="min-h-[48px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
            >
              {PASSING_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="admPhone" className="mb-2 block text-xs font-semibold text-[var(--accent-gold)]">
              Contact Phone
            </label>
            <input
              id="admPhone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 XXXXX XXXXX"
              className="font-mono-nums min-h-[48px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-gold)] focus:outline-none"
            />
          </div>

          {errorMsg && (
            <p className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-500 sm:col-span-2">
              {errorMsg}
            </p>
          )}

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-gold)] px-6 text-sm font-semibold text-[var(--accent-gold-contrast)] transition hover:bg-[var(--accent-gold-hover)] disabled:opacity-60"
            >
              <MessageCircle className="h-4 w-4" />
              {submitting ? 'Preparing inquiry...' : 'Prepare WhatsApp Inquiry'}
            </button>
          </div>
        </form>

        {submittedUrl && (
          <div className="animate-fade-up mt-6 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-5 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-6 w-6 text-emerald-500" />
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Inquiry prepared! Tap below to open WhatsApp and send your details to the school desk.
            </p>
            <a
              href={submittedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-600 px-6 text-sm font-semibold text-white transition hover:bg-emerald-500"
            >
              <MessageCircle className="h-4 w-4" />
              Open WhatsApp Desk
            </a>
          </div>
        )}
      </div>
    </div>
  );
};
