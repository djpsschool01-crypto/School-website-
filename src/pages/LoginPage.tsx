import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  GraduationCap,
  Users,
  Shield,
  Eye,
  EyeOff,
  LogIn,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import { auth, erpIdToEmail } from '../lib/firebase';
import { fetchUserProfile } from '../services/schoolService';
import { useApp } from '../context/AppContext';
import type { RoutePath, UserRole } from '../types/school';

interface LoginPageProps {
  navigate: (to: RoutePath) => void;
  initialRole?: string | null;
}

type PortalTab = 'student' | 'teacher' | 'admin';

function mapAuthError(err: unknown): string {
  const code = err && typeof err === 'object' && 'code' in err ? String((err as { code?: string }).code) : 'unknown';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid ERP ID / Email or password. Please verify your login credentials.';
    case 'auth/invalid-email':
      return 'Please enter a valid ERP ID (e.g. 260101, 260201 or 26T001) or email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network problem. Check your internet connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Authentication.';
    default:
      return `Login failed (${code}).`;
  }
}

function isRoleAllowedOnTab(role: UserRole, tab: PortalTab): boolean {
  if (tab === 'student') return role === 'student' || role === 'owner';
  if (tab === 'teacher') return role === 'teacher' || role === 'faculty' || role === 'admin' || role === 'owner';
  return role === 'admin' || role === 'owner';
}

export const LoginPage: React.FC<LoginPageProps> = ({ navigate, initialRole }) => {
  const { firebaseUser, siteConfig, lang, pushToast } = useApp();
  const isHi = lang === 'hi';

  const normalizedInitial: PortalTab =
    initialRole === 'teacher' || initialRole === 'faculty'
      ? 'teacher'
      : initialRole === 'admin' || initialRole === 'owner'
        ? 'admin'
        : 'student';

  const [tab, setTab] = useState<PortalTab>(normalizedInitial);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resetMsg, setResetMsg] = useState('');

  useEffect(() => {
    setTab(normalizedInitial);
  }, [normalizedInitial]);

  useEffect(() => {
    if (firebaseUser) {
      navigate('/dashboard');
    }
  }, [firebaseUser, navigate]);

  const tabMeta: Record<
    PortalTab,
    {
      label: string;
      heading: string;
      subtitle: string;
      idLabel: string;
      placeholder: string;
      badgeBg: string;
      icon: React.ComponentType<{ className?: string }>;
    }
  > = {
    student: {
      label: isHi ? 'छात्र ERP' : 'Student',
      heading: isHi ? 'छात्र ERP लॉगिन' : 'Student ERP Login',
      subtitle: isHi ? 'उपस्थिति, परिणाम, शुल्क, अवकाश और समय-सारिणी' : 'Attendance, Results, Fees, Leaves & Timetable',
      idLabel: isHi ? 'छात्र ERP ID या ईमेल' : 'Student ERP ID or Email',
      placeholder: 'e.g. 260101',
      badgeBg: 'bg-[#0F274D]',
      icon: GraduationCap,
    },
    teacher: {
      label: isHi ? 'शिक्षक / संकाय' : 'Teacher',
      heading: isHi ? 'शिक्षक एवं संकाय ERP' : 'Teacher & Faculty Login',
      subtitle: isHi ? 'उपस्थिति, अपने विषय के अंक, सामग्री एवं अवकाश' : 'Attendance, Subject Marks, Materials & Leave',
      idLabel: isHi ? 'शिक्षक ERP ID या ईमेल' : 'Teacher ERP ID or Email',
      placeholder: 'e.g. 26T001',
      badgeBg: 'bg-[#134B5F]',
      icon: Users,
    },
    admin: {
      label: isHi ? 'एडमिन / ओनर' : 'Admin',
      heading: isHi ? 'एडमिन / ओनर डैशबोर्ड' : 'Admin & Owner Login',
      subtitle: isHi ? 'संपूर्ण ERP, अंक नियंत्रण, शुल्क, बस एवं वेबसाइट CMS' : 'Full ERP, All Marks, Fees, Transport & Site CMS',
      idLabel: isHi ? 'एडमिन ईमेल या ERP ID' : 'Admin Email or ERP ID',
      placeholder: 'admin@school.com or 26A001',
      badgeBg: 'bg-[#B58927]',
      icon: Shield,
    },
  };

  const current = tabMeta[tab];
  const Icon = current.icon;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setResetMsg('');
    setLoading(true);
    try {
      const loginEmail = erpIdToEmail(identifier);
      if (!loginEmail) {
        setErrorMsg('Please enter your ERP ID or email address.');
        setLoading(false);
        return;
      }

      const cred = await signInWithEmailAndPassword(auth, loginEmail, password);
      const profile = await fetchUserProfile(cred.user.uid);

      if (profile && !profile.active) {
        await signOut(auth);
        setErrorMsg('This ERP account is currently deactivated. Please contact the school admin.');
        setLoading(false);
        return;
      }

      if (profile && !isRoleAllowedOnTab(profile.role, tab)) {
        await signOut(auth);
        setErrorMsg(
          `This ERP ID belongs to the "${profile.role.toUpperCase()}" role. Please switch to the correct login tab.`
        );
        setLoading(false);
        return;
      }

      pushToast(isHi ? 'सफलतापूर्वक लॉगिन हो गया।' : 'Signed in to DJPS ERP successfully.', 'success');
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async () => {
    setErrorMsg('');
    setResetMsg('');
    if (!identifier.trim() || !identifier.includes('@')) {
      setErrorMsg(
        'If you use a personal email, enter it above to receive a reset link. For ERP IDs (e.g. 260101), contact the School Admin to reset.'
      );
      return;
    }
    try {
      await sendPasswordResetEmail(auth, identifier.trim());
      setResetMsg('If this email is registered, a password reset link has been sent.');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-11rem)] items-center justify-center bg-[var(--bg-canvas)] px-4 py-12 sm:px-6">
      <div className="w-full max-w-md">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mb-6 inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-[var(--accent-gold)] transition hover:underline underline-offset-4"
        >
          <ArrowLeft className="h-4 w-4" />
          {isHi ? 'होम पर वापस जाएँ' : 'Back to School Website'}
        </button>

        <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-lg">
          {/* Role Switcher Tabs */}
          <div className="grid grid-cols-3 border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-1.5">
            {(['student', 'teacher', 'admin'] as PortalTab[]).map((t) => {
              const MetaIcon = tabMeta[t].icon;
              const active = tab === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTab(t);
                    setErrorMsg('');
                    setResetMsg('');
                  }}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition ${
                    active
                      ? `${tabMeta[t].badgeBg} text-white shadow-sm`
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <MetaIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{tabMeta[t].label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-7 sm:p-8">
            <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-xl text-white shadow-sm ${current.badgeBg}`}>
              <Icon className="h-6 w-6 text-[#f5dd95]" />
            </div>
            <h1 className="font-display mt-4 text-center text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              {current.heading}
            </h1>
            <p className="mt-1 text-center text-xs text-[var(--text-muted)]">
              {siteConfig.schoolName} · {current.subtitle}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="erpIdentifier" className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                  {current.idLabel}
                </label>
                <input
                  id="erpIdentifier"
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={current.placeholder}
                  className="font-mono-nums min-h-[48px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-gold)] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="erpPassword" className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                  {isHi ? 'पासवर्ड' : 'Password'}
                </label>
                <div className="relative">
                  <input
                    id="erpPassword"
                    type={showPass ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isHi ? 'पासवर्ड दर्ज करें' : 'Enter password'}
                    className="min-h-[48px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] pl-4 pr-12 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[var(--text-muted)] transition hover:text-[var(--accent-gold)]"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleForgot}
                  className="text-xs font-medium text-[var(--accent-gold)] hover:underline underline-offset-4"
                >
                  {isHi ? 'पासवर्ड भूल गए?' : 'Forgot password?'}
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg px-6 text-sm font-semibold text-white transition disabled:opacity-60 ${current.badgeBg} hover:opacity-95`}
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                {loading ? (isHi ? 'सत्यापन हो रहा है...' : 'Signing in...') : `${current.label} Login`}
              </button>

              {errorMsg && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3.5 py-3 text-xs text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {resetMsg && (
                <div className="flex items-start gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-3 text-xs text-emerald-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{resetMsg}</span>
                </div>
              )}
            </form>

            <p className="mt-6 border-t border-[var(--border-hairline)] pt-4 text-center text-xs leading-relaxed text-[var(--text-muted)]">
              {tab === 'admin'
                ? 'Owners & Admins sign in using their registered Firebase email or Admin ERP ID (e.g. 26A001).'
                : 'Use your Year-Batch-Roll ERP ID & password issued by the School Admin (e.g. 260101, 260201 or 26T001).'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
