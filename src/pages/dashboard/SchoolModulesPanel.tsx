import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  Bus,
  Phone,
  BookOpen,
  Search,
  Calendar,
  RefreshCw,
  MessageCircle,
  ArrowLeftRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  deleteLeave,
  deleteLibraryBook,
  deleteSchoolEvent,
  deleteTransportRoute,
  fetchLeaves,
  fetchLibraryBooks,
  fetchLibraryIssues,
  fetchSchoolEvents,
  fetchTransportRoutes,
  saveLeave,
  saveLibraryBook,
  saveLibraryIssue,
  saveSchoolEvent,
  saveTransportRoute,
} from '../../services/schoolService';
import { whatsappLink } from '../../lib/erp';
import { humanizeFirestoreError } from '../../lib/firebase';
import { makeId } from '../../lib/sanitize';
import type {
  LeaveRequest,
  LibraryBook,
  LibraryIssue,
  SchoolEvent,
  TransportRoute,
  UserRole,
} from '../../types/school';

/* ==================== LEAVE MANAGEMENT PANEL ==================== */

export const LeavePanel: React.FC<{ role: UserRole }> = ({ role }) => {
  const { userProfile, pushToast } = useApp();
  const isAdmin = role === 'owner' || role === 'admin';
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
  const [form, setForm] = useState({
    leaveType: 'Sick' as LeaveRequest['leaveType'],
    fromDate: new Date().toISOString().slice(0, 10),
    toDate: new Date().toISOString().slice(0, 10),
    reason: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchLeaves(200);
      if (role === 'student') {
        setLeaves(list.filter((l) => l.applicantUid === userProfile?.uid));
      } else if (role === 'teacher' || role === 'faculty') {
        setLeaves(
          list.filter(
            (l) =>
              l.applicantUid === userProfile?.uid ||
              l.applicantRole === 'student'
          )
        );
      } else {
        setLeaves(list);
      }
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [role, userProfile, pushToast]);

  useEffect(() => { void load(); }, [load]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    setSaving(true);
    try {
      await saveLeave({
        id: makeId('lv'),
        applicantUid: userProfile.uid,
        applicantErpId: userProfile.erpId || '',
        applicantName: userProfile.displayName,
        applicantRole: role,
        className: userProfile.className || '',
        section: userProfile.section || '',
        leaveType: form.leaveType,
        fromDate: form.fromDate,
        toDate: form.toDate,
        reason: form.reason.trim(),
        phone: userProfile.phone || '',
        status: 'Pending',
        createdAt: Date.now(),
      });
      setForm({ ...form, reason: '' });
      pushToast('Leave application submitted.', 'success');
      await load();
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReview = async (req: LeaveRequest, status: 'Approved' | 'Rejected') => {
    const next: LeaveRequest = {
      ...req,
      status,
      reviewedBy: userProfile?.displayName || 'Admin',
      reviewedAt: Date.now(),
    };
    try {
      await saveLeave(next);
      setLeaves((prev) => prev.map((x) => (x.id === req.id ? next : x)));
      pushToast(`Leave ${status.toLowerCase()} for ${req.applicantName}.`, 'success');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  const visible = statusFilter === 'All' ? leaves : leaves.filter((l) => l.status === statusFilter);
  const pendingCount = leaves.filter((l) => l.status === 'Pending').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Leave Management</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {isAdmin
              ? `Approve or reject Student & Staff leave requests (${pendingCount} pending).`
              : 'Apply for leave online and track live approval status.'}
          </p>
        </div>
        <button type="button" onClick={() => void load()} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 text-[var(--accent-gold)] ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Apply Form */}
      {role !== 'owner' && (
        <form onSubmit={handleApply} className="grid gap-4 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-6 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Leave Type</label>
            <select value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value as LeaveRequest['leaveType'] })} className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm">
              <option>Sick</option><option>Casual</option><option>Medical</option><option>Urgent</option><option>Other</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">From Date</label>
            <input type="date" required value={form.fromDate} onChange={(e) => setForm({ ...form, fromDate: e.target.value })} className="font-mono-nums min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">To Date</label>
            <input type="date" required value={form.toDate} onChange={(e) => setForm({ ...form, toDate: e.target.value })} className="font-mono-nums min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          </div>
          <div className="sm:col-span-3">
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Reason *</label>
            <textarea required rows={2} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="State your reason briefly..." className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-sm" />
          </div>
          <div className="sm:col-span-3">
            <button type="submit" disabled={saving} className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--navy-deep)] px-6 text-sm font-semibold text-white">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 text-[#e2b949]" />}
              Submit Leave Application
            </button>
          </div>
        </form>
      )}

      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((st) => (
          <button key={st} type="button" onClick={() => setStatusFilter(st)} className={`min-h-[36px] rounded-md px-3.5 text-xs font-semibold ${statusFilter === st ? 'bg-[var(--navy-deep)] text-white' : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'}`}>
            {st}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5">
        {visible.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--text-muted)]">{loading ? 'Loading...' : 'No leave requests found.'}</p>
        ) : visible.map((l) => (
          <div key={l.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-[var(--text-primary)]">{l.applicantName}</p>
                <span className="font-mono-nums text-[11px] text-[var(--accent-gold)]">
                  {l.applicantErpId ? `${l.applicantErpId} · ` : ''}{l.applicantRole.toUpperCase()}{l.className ? ` · ${l.className}` : ''}
                </span>
                <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                  l.status === 'Approved' ? 'bg-emerald-500/15 text-emerald-700' :
                  l.status === 'Rejected' ? 'bg-rose-500/15 text-rose-700' :
                  'bg-amber-500/15 text-amber-800'
                }`}>
                  {l.status === 'Approved' ? <CheckCircle2 className="h-3 w-3" /> : l.status === 'Rejected' ? <XCircle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                  {l.status}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                <strong>{l.leaveType} Leave</strong> · <span className="font-mono-nums">{l.fromDate} → {l.toDate}</span>
              </p>
              <p className="text-xs text-[var(--text-muted)]">{l.reason}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isAdmin && l.status === 'Pending' && (
                <>
                  <button type="button" onClick={() => void handleReview(l, 'Approved')} className="inline-flex min-h-[34px] items-center gap-1 rounded-md bg-emerald-700 px-3 text-xs font-semibold text-white">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </button>
                  <button type="button" onClick={() => void handleReview(l, 'Rejected')} className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-rose-500/40 px-3 text-xs font-semibold text-rose-600">
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </>
              )}
              {isAdmin && l.phone && (
                <a href={whatsappLink(l.phone, `Namaste ${l.applicantName}, your ${l.leaveType} leave request (${l.fromDate} to ${l.toDate}) at DJPS has been ${l.status.toUpperCase()}.`)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-emerald-600/40 px-2.5 text-xs text-emerald-700">
                  <MessageCircle className="h-3.5 w-3.5" /> Notify
                </a>
              )}
              {(isAdmin || (l.applicantUid === userProfile?.uid && l.status === 'Pending')) && (
                <button type="button" onClick={() => void deleteLeave(l.id).then(load)} className="inline-flex h-8 w-8 items-center justify-center rounded border border-rose-500/35 text-rose-500">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ==================== TRANSPORT / BUS ROUTES PANEL ==================== */

export const TransportPanel: React.FC<{ role: UserRole }> = ({ role }) => {
  const { pushToast } = useApp();
  const isAdmin = role === 'owner' || role === 'admin';
  const [routes, setRoutes] = useState<TransportRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    routeCode: 'R-01',
    routeName: '',
    busNumber: '',
    driverName: '',
    driverPhone: '',
    stops: '',
    pickupTime: '07:00 AM',
    monthlyFee: 800,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRoutes(await fetchTransportRoutes());
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => { void load(); }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveTransportRoute({
        id: makeId('bus'),
        routeCode: form.routeCode.trim().toUpperCase(),
        routeName: form.routeName.trim(),
        busNumber: form.busNumber.trim().toUpperCase(),
        driverName: form.driverName.trim(),
        driverPhone: form.driverPhone.trim(),
        stops: form.stops.trim(),
        pickupTime: form.pickupTime.trim(),
        monthlyFee: Math.max(0, Number(form.monthlyFee) || 0),
        active: true,
      });
      setForm({ ...form, routeCode: `R-0${routes.length + 2}`, routeName: '', busNumber: '', driverName: '', driverPhone: '', stops: '' });
      pushToast('Bus route saved!', 'success');
      await load();
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">School Transport &amp; Bus Routes</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">Live bus route stops, pickup timings, driver contacts, and transport fee structure.</p>
      </div>

      {isAdmin && (
        <form onSubmit={handleSave} className="grid gap-4 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-6 sm:grid-cols-2 lg:grid-cols-4">
          <input required value={form.routeCode} onChange={(e) => setForm({ ...form, routeCode: e.target.value })} placeholder="Route Code (R-01)" className="font-mono-nums min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          <input required value={form.routeName} onChange={(e) => setForm({ ...form, routeName: e.target.value })} placeholder="Route Name (e.g. Chandauli Town)" className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          <input required value={form.busNumber} onChange={(e) => setForm({ ...form, busNumber: e.target.value })} placeholder="Bus No. (UP67 T 1234)" className="font-mono-nums min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          <input required value={form.pickupTime} onChange={(e) => setForm({ ...form, pickupTime: e.target.value })} placeholder="First Pickup (07:00 AM)" className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          <input required value={form.driverName} onChange={(e) => setForm({ ...form, driverName: e.target.value })} placeholder="Driver Name" className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          <input required value={form.driverPhone} onChange={(e) => setForm({ ...form, driverPhone: e.target.value })} placeholder="Driver Phone" className="font-mono-nums min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          <input required type="number" min={0} value={form.monthlyFee} onChange={(e) => setForm({ ...form, monthlyFee: Number(e.target.value) })} placeholder="Monthly Fee ₹" className="font-mono-nums min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          <input required value={form.stops} onChange={(e) => setForm({ ...form, stops: e.target.value })} placeholder="Stops (comma separated)" className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          <div className="sm:col-span-2 lg:col-span-4">
            <button type="submit" disabled={saving} className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--navy-deep)] px-6 text-sm font-semibold text-white">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 text-[#e2b949]" />}
              Add Bus Route
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {routes.length === 0 ? (
          <div className="sm:col-span-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-muted)]">
            {loading ? 'Loading bus routes...' : 'No transport routes added yet.'}
          </div>
        ) : routes.map((r) => (
          <div key={r.id} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--navy-deep)] text-[#f0d07c]">
                  <Bus className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-mono-nums text-xs font-bold text-[var(--accent-gold)]">{r.routeCode} · {r.busNumber}</p>
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">{r.routeName}</h3>
                </div>
              </div>
              {isAdmin && (
                <button type="button" onClick={() => void deleteTransportRoute(r.id).then(load)} className="inline-flex h-8 w-8 items-center justify-center rounded border border-rose-500/35 text-rose-500">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]"><strong>Stops:</strong> {r.stops}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3 text-xs">
              <span className="font-mono-nums text-[var(--text-muted)]">Pickup: <strong className="text-[var(--text-primary)]">{r.pickupTime}</strong></span>
              <span className="font-mono-nums font-bold text-[var(--navy-deep)]">₹{r.monthlyFee}/month</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-[var(--text-secondary)]">Driver: <strong>{r.driverName}</strong></span>
              <a href={`tel:${r.driverPhone}`} className="font-mono-nums inline-flex items-center gap-1 font-semibold text-[var(--accent-gold)]">
                <Phone className="h-3.5 w-3.5" /> {r.driverPhone}
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ==================== LIBRARY OPAC & ISSUE/RETURN PANEL ==================== */

export const LibraryPanel: React.FC<{ role: UserRole }> = ({ role }) => {
  const { userProfile, pushToast } = useApp();
  const isStaff = role !== 'student';
  const [tab, setTab] = useState<'catalog' | 'issues'>('catalog');
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [issues, setIssues] = useState<LibraryIssue[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [bookForm, setBookForm] = useState({ code: '', title: '', author: '', category: 'Academic', shelf: 'A1', totalCopies: 5 });
  const [issueForm, setIssueForm] = useState({
    bookId: '',
    studentErpId: '',
    studentName: '',
    className: 'Class 10',
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [b, iss] = await Promise.all([fetchLibraryBooks(), fetchLibraryIssues()]);
      setBooks(b);
      if (role === 'student') {
        const myErp = (userProfile?.erpId || '').toUpperCase();
        setIssues(iss.filter((i) => myErp && i.studentErpId.toUpperCase() === myErp));
      } else {
        setIssues(iss);
      }
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [role, userProfile, pushToast]);

  useEffect(() => { void load(); }, [load]);

  const handleAddBook = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveLibraryBook({
        id: makeId('bk'),
        code: bookForm.code.trim().toUpperCase(),
        title: bookForm.title.trim(),
        author: bookForm.author.trim(),
        category: bookForm.category.trim(),
        shelf: bookForm.shelf.trim(),
        totalCopies: Math.max(1, Number(bookForm.totalCopies) || 1),
        availableCopies: Math.max(1, Number(bookForm.totalCopies) || 1),
      });
      setBookForm({ code: '', title: '', author: '', category: 'Academic', shelf: 'A1', totalCopies: 5 });
      pushToast('Book added to library catalog.', 'success');
      await load();
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    const book = books.find((b) => b.id === issueForm.bookId);
    if (!book || book.availableCopies <= 0) {
      pushToast('No available copies left for this book.', 'error');
      return;
    }
    try {
      await saveLibraryIssue({
        id: makeId('iss'),
        bookId: book.id,
        bookCode: book.code,
        bookTitle: book.title,
        studentErpId: issueForm.studentErpId.trim().toUpperCase(),
        studentName: issueForm.studentName.trim(),
        className: issueForm.className,
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: issueForm.dueDate,
        status: 'Issued',
        issuedBy: userProfile?.displayName || 'Staff',
      });
      await saveLibraryBook({ ...book, availableCopies: Math.max(0, book.availableCopies - 1) });
      setIssueForm({ ...issueForm, bookId: '', studentErpId: '', studentName: '' });
      pushToast(`Issued "${book.title}" to ${issueForm.studentErpId}.`, 'success');
      await load();
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  const handleReturn = async (issue: LibraryIssue) => {
    try {
      await saveLibraryIssue({ ...issue, status: 'Returned', returnDate: new Date().toISOString().slice(0, 10) });
      const book = books.find((b) => b.id === issue.bookId);
      if (book) {
        await saveLibraryBook({ ...book, availableCopies: Math.min(book.totalCopies, book.availableCopies + 1) });
      }
      pushToast(`Returned "${issue.bookTitle}".`, 'success');
      await load();
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books.filter(
      (b) => !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || b.code.toLowerCase().includes(q)
    );
  }, [books, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Library OPAC &amp; Book Tracker</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Search available library books, track issued books by Student ERP ID, and monitor overdue returns.</p>
        </div>
        <div className="flex gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
          <button type="button" onClick={() => setTab('catalog')} className={`min-h-[36px] rounded-md px-3 text-xs font-semibold ${tab === 'catalog' ? 'bg-[var(--navy-deep)] text-white' : 'text-[var(--text-secondary)]'}`}>
            Catalog ({books.length})
          </button>
          <button type="button" onClick={() => setTab('issues')} className={`min-h-[36px] rounded-md px-3 text-xs font-semibold ${tab === 'issues' ? 'bg-[var(--navy-deep)] text-white' : 'text-[var(--text-secondary)]'}`}>
            Issued Books ({issues.filter((i) => i.status === 'Issued').length})
          </button>
        </div>
      </div>

      {tab === 'catalog' ? (
        <>
          {isStaff && (
            <form onSubmit={handleAddBook} className="grid gap-3 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-5 sm:grid-cols-3">
              <input required value={bookForm.code} onChange={(e) => setBookForm({ ...bookForm, code: e.target.value })} placeholder="Book Code / ISBN" className="font-mono-nums min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
              <input required value={bookForm.title} onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })} placeholder="Book Title" className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
              <input required value={bookForm.author} onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })} placeholder="Author" className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
              <input value={bookForm.category} onChange={(e) => setBookForm({ ...bookForm, category: e.target.value })} placeholder="Category" className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
              <input value={bookForm.shelf} onChange={(e) => setBookForm({ ...bookForm, shelf: e.target.value })} placeholder="Shelf (e.g. A1)" className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
              <div className="flex gap-2">
                <input required type="number" min={1} value={bookForm.totalCopies} onChange={(e) => setBookForm({ ...bookForm, totalCopies: Number(e.target.value) })} className="font-mono-nums min-h-[42px] w-24 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
                <button type="submit" className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--navy-deep)] text-xs font-semibold text-white">
                  <Plus className="h-4 w-4 text-[#e2b949]" /> Add Book
                </button>
              </div>
            </form>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search book title, author, or code..." className="min-h-[42px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredBooks.length === 0 ? (
              <p className="sm:col-span-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-muted)]">
                {loading ? 'Loading catalog...' : 'No books in library catalog yet.'}
              </p>
            ) : filteredBooks.map((b) => (
              <div key={b.id} className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono-nums text-[11px] font-semibold text-[var(--accent-gold)]">{b.code} · Shelf {b.shelf}</span>
                    {isStaff && (
                      <button type="button" onClick={() => void deleteLibraryBook(b.id).then(load)} className="text-rose-500 hover:opacity-75"><Trash2 className="h-3.5 w-3.5" /></button>
                    )}
                  </div>
                  <h3 className="mt-1 text-sm font-bold text-[var(--text-primary)]">{b.title}</h3>
                  <p className="text-xs text-[var(--text-muted)]">{b.author} · {b.category}</p>
                </div>
                <p className={`font-mono-nums mt-3 inline-flex w-fit items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${b.availableCopies > 0 ? 'bg-emerald-500/15 text-emerald-700' : 'bg-rose-500/15 text-rose-700'}`}>
                  <BookOpen className="h-3 w-3" /> {b.availableCopies} / {b.totalCopies} available
                </p>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          {isStaff && books.length > 0 && (
            <form onSubmit={handleIssue} className="grid gap-3 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-5 sm:grid-cols-2 lg:grid-cols-5">
              <select required value={issueForm.bookId} onChange={(e) => setIssueForm({ ...issueForm, bookId: e.target.value })} className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs">
                <option value="">-- Select Book --</option>
                {books.filter((b) => b.availableCopies > 0).map((b) => <option key={b.id} value={b.id}>{b.title} ({b.availableCopies} left)</option>)}
              </select>
              <input required value={issueForm.studentErpId} onChange={(e) => setIssueForm({ ...issueForm, studentErpId: e.target.value.toUpperCase() })} placeholder="Student ERP (260101)" className="font-mono-nums min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs" />
              <input required value={issueForm.studentName} onChange={(e) => setIssueForm({ ...issueForm, studentName: e.target.value })} placeholder="Student Name" className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs" />
              <input required type="date" value={issueForm.dueDate} onChange={(e) => setIssueForm({ ...issueForm, dueDate: e.target.value })} className="font-mono-nums min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs" />
              <button type="submit" className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[var(--navy-deep)] text-xs font-semibold text-white">
                <ArrowLeftRight className="h-3.5 w-3.5 text-[#e2b949]" /> Issue Book
              </button>
            </form>
          )}

          <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5">
            {issues.length === 0 ? (
              <p className="py-10 text-center text-sm text-[var(--text-muted)]">No book issue records yet.</p>
            ) : issues.map((iss) => {
              const overdueDays = iss.status === 'Issued'
                ? Math.max(0, Math.floor((Date.now() - new Date(iss.dueDate).getTime()) / 86400000))
                : 0;
              return (
                <div key={iss.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{iss.bookTitle} <span className="font-mono-nums text-xs text-[var(--text-muted)]">({iss.bookCode})</span></p>
                    <p className="font-mono-nums text-xs text-[var(--accent-gold)]">
                      ERP: {iss.studentErpId} · {iss.studentName} · Issued {iss.issueDate} · Due {iss.dueDate}
                    </p>
                    {overdueDays > 0 && (
                      <p className="mt-0.5 text-[11px] font-bold text-rose-700">Overdue by {overdueDays} day(s)</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded px-2.5 py-0.5 text-xs font-semibold ${iss.status === 'Returned' ? 'bg-emerald-500/15 text-emerald-700' : 'bg-amber-500/15 text-amber-800'}`}>
                      {iss.status}
                    </span>
                    {isStaff && iss.status === 'Issued' && (
                      <button type="button" onClick={() => void handleReturn(iss)} className="min-h-[34px] rounded-md bg-[var(--navy-deep)] px-3 text-xs font-semibold text-white">
                        Mark Returned
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

/* ==================== ACADEMIC CALENDAR & SCHOOL EVENTS ==================== */

export const EventsPanel: React.FC<{ role: UserRole }> = ({ role }) => {
  const { userProfile, pushToast } = useApp();
  const isAdmin = role === 'owner' || role === 'admin';
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: '',
    date: new Date().toISOString().slice(0, 10),
    category: 'Academic' as SchoolEvent['category'],
    description: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setEvents(await fetchSchoolEvents());
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => { void load(); }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveSchoolEvent({
        id: makeId('ev'),
        title: form.title.trim(),
        date: form.date,
        category: form.category,
        description: form.description.trim(),
        createdBy: userProfile?.displayName || 'Admin',
        createdAt: Date.now(),
      });
      setForm({ ...form, title: '', description: '' });
      pushToast('Event added to academic calendar.', 'success');
      await load();
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Academic Calendar &amp; Events</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">Holidays, exam dates, PTMs, sports day, and school celebrations.</p>
      </div>

      {isAdmin && (
        <form onSubmit={handleAdd} className="grid gap-3 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-5 sm:grid-cols-3">
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Event Title (e.g. Annual Sports Day)" className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          <input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="font-mono-nums min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as SchoolEvent['category'] })} className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm">
            <option>Academic</option><option>Exam</option><option>Holiday</option><option>PTM</option><option>Sports</option><option>Cultural</option>
          </select>
          <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Brief details or instructions..." className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm sm:col-span-2" />
          <button type="submit" className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[var(--navy-deep)] text-xs font-semibold text-white">
            <Plus className="h-4 w-4 text-[#e2b949]" /> Add Event
          </button>
        </form>
      )}

      <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5">
        {events.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--text-muted)]">{loading ? 'Loading events...' : 'No calendar events scheduled yet.'}</p>
        ) : events.map((ev) => (
          <div key={ev.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">{ev.title}</p>
                <p className="font-mono-nums text-xs text-[var(--accent-gold)]">{ev.date} · {ev.category}</p>
                {ev.description && <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{ev.description}</p>}
              </div>
            </div>
            {isAdmin && (
              <button type="button" onClick={() => void deleteSchoolEvent(ev.id).then(load)} className="inline-flex h-8 w-8 items-center justify-center rounded border border-rose-500/35 text-rose-500">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
