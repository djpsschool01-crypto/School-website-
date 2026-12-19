import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Globe,
  Bell,
  FileSignature,
  Images,
  BookOpen,
  Inbox,
  Mail,
  Users,
  GraduationCap,
  CalendarCheck,
  FileText,
  Award,
  Clock,
  ShieldCheck,
  User,
  LogOut,
  Menu,
  X,
  Home,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DashboardOverview, type DashboardTab } from './dashboard/DashboardOverview';
import { SiteCmsEditor } from './dashboard/SiteCmsEditor';
import { DisclosuresPanel, NoticesPanel } from './dashboard/NoticesAndDisclosurePanel';
import { AcademicsEditorPanel, GalleryManagerPanel } from './dashboard/GalleryAndAcademicsPanel';
import {
  AdmissionsInboxPanel,
  ContactMessagesPanel,
  FacultyPanel,
  StudentsPanel,
  UserRolesPanel,
} from './dashboard/PeopleAndInboxPanel';
import {
  AttendancePanel,
  MaterialsPanel,
  MyProfilePanel,
  ResultsPanel,
  TimetablePanel,
} from './dashboard/AcademicOperationsPanel';
import { FeesPanel } from './dashboard/FeesPanel';
import { EventsPanel, LeavePanel, LibraryPanel, TransportPanel } from './dashboard/SchoolModulesPanel';
import { IndianRupee, CalendarClock, Bus, Library, CalendarDays } from 'lucide-react';
import type { RoutePath, UserRole } from '../types/school';

interface DashboardPageProps {
  navigate: (to: RoutePath, query?: Record<string, string>) => void;
}

interface NavItem {
  id: DashboardTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const DASH_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, roles: ['owner', 'admin', 'teacher', 'faculty', 'student'] },
  { id: 'cms', label: 'Website Editor', icon: Globe, roles: ['owner'] },
  { id: 'notices', label: 'Notices', icon: Bell, roles: ['owner', 'admin', 'teacher'] },
  { id: 'disclosures', label: 'Mandatory Disclosure', icon: FileSignature, roles: ['owner', 'admin'] },
  { id: 'gallery', label: 'Gallery', icon: Images, roles: ['owner', 'admin', 'teacher', 'faculty'] },
  { id: 'academics', label: 'CBSE Archives', icon: BookOpen, roles: ['owner', 'admin'] },
  { id: 'admissions', label: 'Admissions Inbox', icon: Inbox, roles: ['owner', 'admin'] },
  { id: 'messages', label: 'Contact Messages', icon: Mail, roles: ['owner', 'admin'] },
  { id: 'faculty', label: 'Faculty Directory', icon: Users, roles: ['owner', 'admin'] },
  { id: 'students', label: 'Students Roster', icon: GraduationCap, roles: ['owner', 'admin', 'teacher', 'faculty'] },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck, roles: ['owner', 'admin', 'teacher', 'faculty', 'student'] },
  { id: 'fees', label: 'Fees & Receipts', icon: IndianRupee, roles: ['owner', 'admin', 'student'] },
  { id: 'materials', label: 'Study Materials', icon: FileText, roles: ['owner', 'admin', 'teacher', 'faculty', 'student'] },
  { id: 'results', label: 'Exam Results', icon: Award, roles: ['owner', 'admin', 'teacher', 'faculty', 'student'] },
  { id: 'timetable', label: 'Timetable', icon: Clock, roles: ['owner', 'admin', 'teacher', 'faculty', 'student'] },
  { id: 'leaves', label: 'Leave Requests', icon: CalendarClock, roles: ['owner', 'admin', 'teacher', 'faculty', 'student'] },
  { id: 'transport', label: 'Bus & Transport', icon: Bus, roles: ['owner', 'admin', 'teacher', 'faculty', 'student'] },
  { id: 'library', label: 'Library OPAC', icon: Library, roles: ['owner', 'admin', 'teacher', 'faculty', 'student'] },
  { id: 'events', label: 'Academic Calendar', icon: CalendarDays, roles: ['owner', 'admin', 'teacher', 'faculty', 'student'] },
  { id: 'roles', label: 'ERP IDs & Subjects', icon: ShieldCheck, roles: ['owner', 'admin'] },
  { id: 'profile', label: 'My ERP Profile', icon: User, roles: ['owner', 'admin', 'teacher', 'faculty', 'student'] },
];

export const DashboardPage: React.FC<DashboardPageProps> = ({ navigate }) => {
  const { authReady, firebaseUser, userProfile, userRole, siteConfig, logout } = useApp();
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [mobileMenu, setMobileMenu] = useState(false);

  useEffect(() => {
    if (authReady && !firebaseUser) {
      navigate('/admin-login');
    }
  }, [authReady, firebaseUser, navigate]);

  if (!authReady || !firebaseUser) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center text-sm text-[var(--text-secondary)]">
        Checking session...
      </div>
    );
  }

  const role: UserRole = userRole || 'student';
  const allowedTabs = DASH_NAV.filter((n) => n.roles.includes(role));
  const safeTab = allowedTabs.some((n) => n.id === activeTab) ? activeTab : 'overview';
  const currentMeta = allowedTabs.find((n) => n.id === safeTab);

  const handleSignOut = async () => {
    await logout();
    navigate('/');
  };

  const renderPanel = () => {
    switch (safeTab) {
      case 'overview':
        return <DashboardOverview role={role} onSelectTab={setActiveTab} />;
      case 'cms':
        return <SiteCmsEditor />;
      case 'notices':
        return <NoticesPanel />;
      case 'disclosures':
        return <DisclosuresPanel navigate={navigate} />;
      case 'gallery':
        return <GalleryManagerPanel />;
      case 'academics':
        return <AcademicsEditorPanel />;
      case 'admissions':
        return <AdmissionsInboxPanel />;
      case 'messages':
        return <ContactMessagesPanel />;
      case 'faculty':
        return <FacultyPanel />;
      case 'students':
        return <StudentsPanel />;
      case 'attendance':
        return <AttendancePanel role={role} />;
      case 'fees':
        return <FeesPanel role={role} />;
      case 'materials':
        return <MaterialsPanel role={role} />;
      case 'results':
        return <ResultsPanel role={role} />;
      case 'timetable':
        return <TimetablePanel role={role} />;
      case 'leaves':
        return <LeavePanel role={role} />;
      case 'transport':
        return <TransportPanel role={role} />;
      case 'library':
        return <LibraryPanel role={role} />;
      case 'events':
        return <EventsPanel role={role} />;
      case 'roles':
        return <UserRolesPanel />;
      case 'profile':
        return <MyProfilePanel />;
      default:
        return <DashboardOverview role={role} onSelectTab={setActiveTab} />;
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-white/15 bg-[var(--navy-deep)] px-5 py-5 text-white">
        <div className="min-w-0">
          <p className="font-display truncate text-base font-bold text-white">
            {siteConfig.shortName}
          </p>
          <p className="font-mono-nums text-[11px] uppercase tracking-wider text-[#e2b949]">
            {role} ERP Portal
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenu(false)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {allowedTabs.map((item) => {
          const Icon = item.icon;
          const active = safeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenu(false);
              }}
              className={`flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3.5 py-2 text-left text-sm transition ${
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
      </nav>

      <div className="space-y-2 border-t border-[var(--border-hairline)] p-4">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-accent)]"
        >
          <Home className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
          View Public Website
        </button>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-rose-500/35 text-xs font-medium text-rose-500 transition hover:bg-rose-500/10"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenu && (
        <div
          className="fixed inset-0 z-[1100] bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenu(false)}
        >
          <aside
            className="h-full w-72 border-r border-[var(--border-accent)] bg-[var(--bg-surface)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-[800] flex h-16 items-center justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenu(true)}
              aria-label="Open dashboard menu"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--accent-gold)] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="truncate text-sm text-[var(--text-muted)]">
              Portal / <span className="font-medium text-[var(--text-primary)]">{currentMeta?.label || 'Overview'}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 text-right">
            <div className="hidden sm:block">
              <p className="text-xs font-semibold text-[var(--text-primary)]">{userProfile?.displayName || 'User'}</p>
              <p className="font-mono-nums text-[11px] uppercase text-[var(--accent-gold)]">{role}</p>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {renderPanel()}
        </main>
      </div>
    </div>
  );
};
