import React, { useEffect, useState } from 'react';
import {
  Bell,
  FileSignature,
  Images,
  Users,
  GraduationCap,
  Inbox,
  BookOpen,
  ArrowRight,
  Download,
  IndianRupee,
  CalendarClock,
  Bus,
  Library,
  CalendarDays,
  Lock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  fetchAdmissions,
  fetchDisclosures,
  fetchFees,
  fetchLeaves,
  fetchNotices,
  fetchStudents,
  fetchStudyMaterials,
} from '../../services/schoolService';
import { downloadJson } from '../../lib/sanitize';
import type { UserRole } from '../../types/school';

export type DashboardTab =
  | 'overview'
  | 'cms'
  | 'notices'
  | 'disclosures'
  | 'gallery'
  | 'academics'
  | 'admissions'
  | 'messages'
  | 'faculty'
  | 'students'
  | 'attendance'
  | 'materials'
  | 'results'
  | 'timetable'
  | 'fees'
  | 'leaves'
  | 'transport'
  | 'library'
  | 'events'
  | 'roles'
  | 'profile';

interface DashboardOverviewProps {
  role: UserRole;
  onSelectTab: (tab: DashboardTab) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({ role, onSelectTab }) => {
  const { siteConfig, galleryItems, facultyList, academics, userProfile, pushToast } = useApp();
  const [counts, setCounts] = useState({
    notices: 0,
    disclosures: 0,
    students: 0,
    admissions: 0,
    materials: 0,
    pendingLeaves: 0,
    feeCollected: 0,
    feeDue: 0,
  });

  useEffect(() => {
    let active = true;
    void (async () => {
      const results = await Promise.allSettled([
        fetchNotices(50),
        fetchDisclosures(50),
        role === 'student' ? Promise.resolve([]) : fetchStudents(),
        role === 'owner' || role === 'admin' ? fetchAdmissions() : Promise.resolve([]),
        fetchStudyMaterials(),
        fetchLeaves(100),
        role === 'owner' || role === 'admin' ? fetchFees(250) : Promise.resolve([]),
      ]);
      if (!active) return;
      const leaves = results[5].status === 'fulfilled' ? results[5].value : [];
      const fees = results[6].status === 'fulfilled' ? results[6].value : [];
      const expected = fees.reduce((s, f) => s + (Number(f.amount) || 0), 0);
      const collected = fees.reduce((s, f) => s + (Number(f.paidAmount) || 0), 0);
      setCounts({
        notices: results[0].status === 'fulfilled' ? results[0].value.length : 0,
        disclosures: results[1].status === 'fulfilled' ? results[1].value.length : 0,
        students: results[2].status === 'fulfilled' ? results[2].value.length : 0,
        admissions: results[3].status === 'fulfilled' ? results[3].value.length : 0,
        materials: results[4].status === 'fulfilled' ? results[4].value.length : 0,
        pendingLeaves: leaves.filter((l) => l.status === 'Pending').length,
        feeCollected: collected,
        feeDue: Math.max(expected - collected, 0),
      });
    })();
    return () => {
      active = false;
    };
  }, [role]);

  const isOwner = role === 'owner';
  const isAdmin = role === 'owner' || role === 'admin';
  const isStaff = isAdmin || role === 'teacher' || role === 'faculty';

  const stats =
    role === 'student'
      ? [
          { label: 'Active Notices', value: counts.notices, icon: Bell, tab: 'notices' as DashboardTab, clickable: false },
          { label: 'Study Materials', value: counts.materials, icon: BookOpen, tab: 'materials' as DashboardTab, clickable: true },
          { label: 'Library OPAC', value: 'Search', icon: Library, tab: 'library' as DashboardTab, clickable: true },
          { label: 'School Calendar', value: 'View', icon: CalendarDays, tab: 'events' as DashboardTab, clickable: true },
        ]
      : [
          { label: 'Students Roster', value: counts.students, icon: GraduationCap, tab: 'students' as DashboardTab, clickable: true },
          { label: 'Live Notices', value: counts.notices, icon: Bell, tab: 'notices' as DashboardTab, clickable: true },
          { label: 'Pending Leaves', value: counts.pendingLeaves, icon: CalendarClock, tab: 'leaves' as DashboardTab, clickable: true },
          ...(isAdmin
            ? [
                { label: 'Fees Collected', value: `₹${counts.feeCollected.toLocaleString('en-IN')}`, icon: IndianRupee, tab: 'fees' as DashboardTab, clickable: true },
                { label: 'Admission Queries', value: counts.admissions, icon: Inbox, tab: 'admissions' as DashboardTab, clickable: true },
                { label: 'Disclosure Docs', value: counts.disclosures, icon: FileSignature, tab: 'disclosures' as DashboardTab, clickable: true },
              ]
            : [
                { label: 'Study Materials', value: counts.materials, icon: BookOpen, tab: 'materials' as DashboardTab, clickable: true },
                { label: 'Faculty Profiles', value: facultyList.length, icon: Users, tab: 'faculty' as DashboardTab, clickable: false },
                { label: 'Gallery Photos', value: galleryItems.length, icon: Images, tab: 'gallery' as DashboardTab, clickable: true },
              ]),
        ];

  const handleExportSnapshot = () => {
    downloadJson(`djps-site-backup-${new Date().toISOString().slice(0, 10)}.json`, {
      exportedAt: new Date().toISOString(),
      siteConfig,
      academics,
      galleryItems,
      facultyList,
    });
    pushToast('Exported site backup JSON for GitHub archival.', 'success');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <p className="text-xs font-semibold text-[var(--accent-gold)]">
            {role.charAt(0).toUpperCase() + role.slice(1)} Dashboard
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold text-[var(--text-primary)]">
            Welcome, {userProfile?.displayName || 'User'}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {userProfile?.erpId ? (
              <span className="font-mono-nums mr-2 text-xs font-semibold text-[var(--navy-deep)]">
                ERP ID: {userProfile.erpId} ·
              </span>
            ) : null}
            {role === 'student'
              ? 'Check your attendance, marks, fees, homework, bus routes, library books, and leave requests.'
              : 'Manage classes, marks, attendance, fees, and school updates.'}
          </p>
        </div>
        {isOwner && (
          <button
            type="button"
            onClick={handleExportSnapshot}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-accent)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--accent-gold)] transition hover:bg-[var(--accent-gold-soft)]"
          >
            <Download className="h-4 w-4" />
            Export GitHub JSON Backup
          </button>
        )}
      </div>

      {/* Teacher Assigned Subjects Badge */}
      {(role === 'teacher' || role === 'faculty') && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--accent-gold-soft)] px-4 py-3 text-xs text-[var(--navy-deep)]">
          <Lock className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
          <span>
            <strong>Subject Marks Permission:</strong>{' '}
            {userProfile?.assignedSubjects?.length
              ? `You can upload/edit marks strictly for: ${userProfile.assignedSubjects.join(', ')}.`
              : 'No subjects assigned yet — ask the School Admin/Owner to assign your teaching subject(s).'}
          </span>
        </div>
      )}

      {/* Summary Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <button
              key={stat.label}
              type="button"
              disabled={!stat.clickable}
              onClick={() => stat.clickable && onSelectTab(stat.tab)}
              className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-left transition hover:-translate-y-0.5 hover:border-[var(--border-accent)] hover:shadow-sm disabled:cursor-default disabled:hover:translate-y-0 disabled:hover:border-[var(--border-hairline)]"
            >
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)]">{stat.label}</p>
                <p className="font-mono-nums mt-1 text-3xl font-bold text-[var(--text-primary)]">
                  {stat.value}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--navy-deep)] text-[#f0d07c]">
                <Icon className="h-5 w-5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="font-display mb-4 text-xl font-semibold text-[var(--text-primary)]">
          Quick ERP Modules
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {isOwner && (
            <ActionCard
              title="Edit Whole Website & Theme"
              desc="Hero slides, awards, director message, About, campus cards, contact & colors."
              onClick={() => onSelectTab('cms')}
            />
          )}
          {isAdmin && (
            <ActionCard
              title="Auto ERP IDs & Subject Locks"
              desc="Generate 260101 / 260201 / 260301 logins & assign teacher subjects."
              onClick={() => onSelectTab('roles')}
            />
          )}
          {isStaff && (
            <ActionCard
              title="Students Roster & ID Cards"
              desc="Bulk paste import, auto YYBBRR ERP IDs, CSV export & printable ID cards."
              onClick={() => onSelectTab('students')}
            />
          )}
          <ActionCard
            title={isStaff ? 'Marks Grid & Report Cards' : 'My Report Cards'}
            desc={
              isAdmin
                ? 'Full access to all subjects, draft approval, toppers & CSV export.'
                : isStaff
                  ? 'Fast bulk marks entry locked to your assigned subject(s).'
                  : 'View published marks, CBSE grades & print official report cards.'
            }
            onClick={() => onSelectTab('results')}
          />
          {isStaff && (
            <ActionCard
              title="Mark Daily Attendance"
              desc="Mark all present, export CSV & send 1-click WhatsApp absent alerts."
              onClick={() => onSelectTab('attendance')}
            />
          )}
          {(isAdmin || role === 'student') && (
            <ActionCard
              title={role === 'student' ? 'My Fee Ledger & Receipts' : 'Fee Management ERP'}
              desc={role === 'student' ? 'Check dues and print receipts.' : 'Bulk class invoices, Cash/UPI/Bank entries & CSV export.'}
              onClick={() => onSelectTab('fees')}
            />
          )}
          <ActionCard
            title="Leave Management"
            desc={isAdmin ? 'Approve/reject staff & student leaves with WhatsApp alerts.' : 'Submit leave applications and check live approval status.'}
            onClick={() => onSelectTab('leaves')}
          />
          <ActionCard
            title="School Transport & Bus Routes"
            desc="Bus routes, stops, pickup timings, driver phone & monthly fee."
            onClick={() => onSelectTab('transport')}
          />
          <ActionCard
            title="Library OPAC & Book Tracker"
            desc="Search catalog, issue/return by student ERP ID & track overdue days."
            onClick={() => onSelectTab('library')}
          />
          <ActionCard
            title="Academic Calendar & Events"
            desc="Exams, holidays, PTMs, sports day & cultural celebrations."
            onClick={() => onSelectTab('events')}
          />
          {isStaff && (
            <ActionCard
              title="Post Official Notice"
              desc="Publish directly to the live DJPS Notice Board."
              onClick={() => onSelectTab('notices')}
            />
          )}
          <ActionCard
            title="Study Materials & Homework"
            desc={isStaff ? 'Share homework with due dates, notes & PDF links.' : 'Download notes and class homework.'}
            onClick={() => onSelectTab('materials')}
          />
          <ActionCard
            title="Class Timetable"
            desc={isStaff ? 'Edit weekly period schedules for any class.' : 'Check your weekly class periods.'}
            onClick={() => onSelectTab('timetable')}
          />
        </div>
      </div>

      {/* Campus Facilities Strip */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-5 py-3 text-xs text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--navy-deep)]"><Bus className="h-3.5 w-3.5 text-[var(--accent-gold)]" /> Transport</span>
        <span>·</span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--navy-deep)]"><Library className="h-3.5 w-3.5 text-[var(--accent-gold)]" /> Library OPAC</span>
        <span>·</span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--navy-deep)]"><CalendarClock className="h-3.5 w-3.5 text-[var(--accent-gold)]" /> Leave Approval</span>
        <span>·</span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--navy-deep)]"><CalendarDays className="h-3.5 w-3.5 text-[var(--accent-gold)]" /> Academic Calendar</span>
      </div>
    </div>
  );
};

const ActionCard: React.FC<{ title: string; desc: string; onClick: () => void }> = ({
  title,
  desc,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-left transition hover:-translate-y-0.5 hover:border-[var(--border-accent)] hover:shadow-sm"
  >
    <div>
      <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
      <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{desc}</p>
    </div>
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-gold)]">
      Open <ArrowRight className="h-3.5 w-3.5" />
    </span>
  </button>
);
