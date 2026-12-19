import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Printer,
  RefreshCw,
  IndianRupee,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  Download,
  Layers,
  Search,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CLASS_LIST, SECTIONS } from '../../data/defaultSiteData';
import { deleteFee, fetchFees, fetchStudents, saveFee } from '../../services/schoolService';
import { downloadCsv } from '../../lib/erp';
import { humanizeFirestoreError } from '../../lib/firebase';
import { makeId } from '../../lib/sanitize';
import type { FeeRecord, StudentRecord, UserRole } from '../../types/school';

export const FeesPanel: React.FC<{ role: UserRole }> = ({ role }) => {
  const { userProfile, siteConfig, pushToast } = useApp();
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bulkGenerating, setBulkGenerating] = useState(false);
  const [showBulkBox, setShowBulkBox] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'All' | 'Paid' | 'Partial' | 'Pending'>('All');
  const [search, setSearch] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState<FeeRecord | null>(null);

  const canEdit = role === 'owner' || role === 'admin';

  const [form, setForm] = useState({
    studentId: '',
    studentErpId: '',
    studentUid: '',
    studentName: '',
    className: 'Class 10',
    section: 'A',
    rollNo: '',
    feeType: 'Tuition' as FeeRecord['feeType'],
    period: 'Term 1 (2026-27)',
    amount: 2500,
    paidAmount: 0,
    dueDate: new Date().toISOString().slice(0, 10),
    paymentMode: 'Cash' as NonNullable<FeeRecord['paymentMode']>,
    remarks: '',
  });

  const [bulkForm, setBulkForm] = useState({
    className: 'Class 10',
    section: 'A',
    feeType: 'Tuition' as FeeRecord['feeType'],
    period: `${new Date().toLocaleString('en-IN', { month: 'long' })} ${new Date().getFullYear()}`,
    amount: 2500,
    dueDate: new Date().toISOString().slice(0, 10),
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [feeRows, stuRows] = await Promise.all([
        fetchFees(350),
        canEdit ? fetchStudents() : Promise.resolve([]),
      ]);
      if (role === 'student') {
        const myErp = (userProfile?.erpId || '').toUpperCase();
        const myUid = userProfile?.uid || '';
        const myRoll = (userProfile?.rollNo || '').trim().toLowerCase();
        setFees(
          feeRows.filter(
            (f) =>
              (myUid && f.studentUid === myUid) ||
              (myErp && f.studentErpId?.toUpperCase() === myErp) ||
              (myRoll && f.rollNo.toLowerCase() === myRoll && f.className === userProfile?.className)
          )
        );
      } else {
        setFees(feeRows);
      }
      setStudents(stuRows);
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [canEdit, role, userProfile, pushToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSelectStudent = (stuId: string) => {
    const stu = students.find((s) => s.id === stuId);
    if (!stu) {
      setForm((prev) => ({ ...prev, studentId: '' }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      studentId: stu.id,
      studentErpId: stu.erpId || '',
      studentUid: stu.uid || '',
      studentName: stu.name,
      className: stu.className,
      section: stu.section,
      rollNo: stu.rollNo,
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const amount = Math.max(0, Number(form.amount) || 0);
      const paidAmount = Math.min(amount, Math.max(0, Number(form.paidAmount) || 0));
      const status: FeeRecord['status'] =
        paidAmount >= amount && amount > 0 ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Pending';
      const receiptNo =
        paidAmount > 0 ? `DJPS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}` : '';

      const record: FeeRecord = {
        id: makeId('fee'),
        studentId: form.studentId || form.rollNo.trim(),
        studentErpId: form.studentErpId.trim().toUpperCase(),
        studentUid: form.studentUid.trim(),
        studentName: form.studentName.trim(),
        className: form.className,
        section: form.section,
        rollNo: form.rollNo.trim(),
        feeType: form.feeType,
        period: form.period.trim(),
        amount,
        paidAmount,
        dueDate: form.dueDate,
        paidDate: paidAmount > 0 ? new Date().toISOString().slice(0, 10) : '',
        receiptNo,
        paymentMode: form.paymentMode,
        status,
        remarks: form.remarks.trim(),
        updatedBy: userProfile?.displayName || 'Admin',
        updatedAt: Date.now(),
      };
      await saveFee(record);
      setForm((prev) => ({
        ...prev,
        studentId: '',
        studentErpId: '',
        studentUid: '',
        studentName: '',
        rollNo: '',
        paidAmount: 0,
        remarks: '',
      }));
      pushToast(`Fee record saved (${status}).`, 'success');
      await load();
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetStudents = students.filter(
      (s) => s.className === bulkForm.className && s.section === bulkForm.section && s.status !== 'Transferred'
    );
    if (targetStudents.length === 0) {
      pushToast(`No active students found in ${bulkForm.className}-${bulkForm.section}.`, 'info');
      return;
    }
    setBulkGenerating(true);
    let created = 0;
    try {
      for (const s of targetStudents) {
        const exists = fees.some(
          (f) =>
            (f.studentId === s.id || (s.erpId && f.studentErpId === s.erpId)) &&
            f.feeType === bulkForm.feeType &&
            f.period.trim().toLowerCase() === bulkForm.period.trim().toLowerCase()
        );
        if (exists) continue;
        await saveFee({
          id: makeId('fee'),
          studentId: s.id,
          studentErpId: s.erpId || '',
          studentUid: s.uid || '',
          studentName: s.name,
          className: s.className,
          section: s.section,
          rollNo: s.rollNo,
          feeType: bulkForm.feeType,
          period: bulkForm.period.trim(),
          amount: Math.max(0, Number(bulkForm.amount) || 0),
          paidAmount: 0,
          dueDate: bulkForm.dueDate,
          paidDate: '',
          receiptNo: '',
          paymentMode: 'Cash',
          status: 'Pending',
          remarks: 'Bulk generated invoice',
          updatedBy: userProfile?.displayName || 'Admin',
          updatedAt: Date.now(),
        });
        created++;
      }
      pushToast(
        created > 0
          ? `Generated ${created} fee invoice(s) for ${bulkForm.className}-${bulkForm.section}.`
          : 'All students in this class already have this invoice.',
        'success'
      );
      setShowBulkBox(false);
      await load();
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setBulkGenerating(false);
    }
  };

  const handleMarkPaid = async (row: FeeRecord) => {
    try {
      const updated: FeeRecord = {
        ...row,
        paidAmount: row.amount,
        status: 'Paid',
        paidDate: new Date().toISOString().slice(0, 10),
        receiptNo:
          row.receiptNo || `DJPS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        updatedBy: userProfile?.displayName || 'Admin',
        updatedAt: Date.now(),
      };
      await saveFee(updated);
      setFees((prev) => prev.map((x) => (x.id === row.id ? updated : x)));
      pushToast(`Marked ${row.studentName}'s fee as Paid.`, 'success');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this fee entry?')) return;
    try {
      await deleteFee(id);
      setFees((prev) => prev.filter((x) => x.id !== id));
      pushToast('Fee record deleted.', 'info');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return fees.filter((f) => {
      const ms = filterStatus === 'All' || f.status === filterStatus;
      const mq =
        !q ||
        f.studentName.toLowerCase().includes(q) ||
        (f.studentErpId || '').toLowerCase().includes(q) ||
        f.period.toLowerCase().includes(q) ||
        (f.receiptNo || '').toLowerCase().includes(q);
      return ms && mq;
    });
  }, [fees, filterStatus, search]);

  const handleExportCsv = () => {
    const headers = ['Receipt No', 'ERP ID', 'Student', 'Class', 'Section', 'Roll No', 'Type', 'Period', 'Total', 'Paid', 'Balance', 'Status', 'Mode', 'Paid/Due Date'];
    const rows = filtered.map((f) => [
      f.receiptNo || '',
      f.studentErpId || '',
      f.studentName,
      f.className,
      f.section,
      f.rollNo,
      f.feeType,
      f.period,
      f.amount,
      f.paidAmount,
      Math.max(f.amount - f.paidAmount, 0),
      f.status,
      f.paymentMode || '',
      f.paidDate || f.dueDate,
    ]);
    downloadCsv(`djps-fees-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    pushToast('Exported fee ledger CSV.', 'success');
  };

  const totalExpected = fees.reduce((s, f) => s + (Number(f.amount) || 0), 0);
  const totalCollected = fees.reduce((s, f) => s + (Number(f.paidAmount) || 0), 0);
  const totalDue = Math.max(totalExpected - totalCollected, 0);
  const collectionPct = totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            {role === 'student' ? 'My Fee Ledger & Receipts' : 'Fee Management ERP'}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {role === 'student'
              ? 'View your paid/pending school fee installments and print official receipts.'
              : 'Assign fees individually or bulk-generate for a whole class, track dues, export CSV, and print receipts.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <button
              type="button"
              onClick={() => setShowBulkBox((v) => !v)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-accent)] bg-[var(--accent-gold-soft)] px-3.5 text-xs font-semibold text-[var(--navy-deep)]"
            >
              <Layers className="h-3.5 w-3.5 text-[var(--accent-gold)]" /> Bulk Class Invoices
            </button>
          )}
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent-gold)]" /> Export CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[var(--accent-gold)] ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Total Fees Billed</p>
          <p className="font-mono-nums mt-1.5 flex items-center text-2xl font-bold text-[var(--text-primary)]">
            <IndianRupee className="h-5 w-5 text-[var(--accent-gold)]" />
            {totalExpected.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">{collectionPct}% collected overall</p>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Collected</p>
          <p className="font-mono-nums mt-1.5 flex items-center text-2xl font-bold text-emerald-700">
            <IndianRupee className="h-5 w-5" />
            {totalCollected.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Pending Dues</p>
          <p className="font-mono-nums mt-1.5 flex items-center text-2xl font-bold text-rose-700">
            <IndianRupee className="h-5 w-5" />
            {totalDue.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Bulk Class Invoice Generator */}
      {canEdit && showBulkBox && (
        <form
          onSubmit={handleBulkGenerate}
          className="grid gap-3 rounded-xl border-2 border-[var(--navy-deep)]/25 bg-[var(--bg-elevated)] p-5 sm:grid-cols-3 lg:grid-cols-6"
        >
          <div className="sm:col-span-3 lg:col-span-6">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--navy-deep)]">
              1-Click Bulk Class Fee Invoice Generator (Skips duplicates automatically)
            </p>
          </div>
          <select value={bulkForm.className} onChange={(e) => setBulkForm({ ...bulkForm, className: e.target.value })} className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-white px-3 text-xs">
            {CLASS_LIST.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={bulkForm.section} onChange={(e) => setBulkForm({ ...bulkForm, section: e.target.value })} className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-white px-3 text-xs">
            {SECTIONS.map((s) => <option key={s} value={s}>Section {s}</option>)}
          </select>
          <select value={bulkForm.feeType} onChange={(e) => setBulkForm({ ...bulkForm, feeType: e.target.value as FeeRecord['feeType'] })} className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-white px-3 text-xs">
            {['Tuition', 'Admission', 'Transport', 'Examination', 'Library', 'Annual', 'Other'].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <input required value={bulkForm.period} onChange={(e) => setBulkForm({ ...bulkForm, period: e.target.value })} placeholder="Month / Term" className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-white px-3 text-xs" />
          <input required type="number" min={0} value={bulkForm.amount} onChange={(e) => setBulkForm({ ...bulkForm, amount: Number(e.target.value) })} placeholder="Amount ₹" className="font-mono-nums min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-white px-3 text-xs" />
          <button type="submit" disabled={bulkGenerating} className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[var(--navy-deep)] px-3 text-xs font-semibold text-white">
            {bulkGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Layers className="h-3.5 w-3.5 text-[#e2b949]" />}
            Generate
          </button>
        </form>
      )}

      {canEdit && (
        <form
          onSubmit={handleCreate}
          className="grid gap-4 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-6 sm:grid-cols-3"
        >
          {students.length > 0 && (
            <div className="sm:col-span-3">
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                Quick Select Student from Roster (optional)
              </label>
              <select
                value={form.studentId}
                onChange={(e) => handleSelectStudent(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="">-- Choose enrolled student or type manually below --</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.className}-{s.section}, Roll #{s.rollNo}{s.erpId ? `, ERP: ${s.erpId}` : ''})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Student Name *</label>
            <input required value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">ERP ID (e.g. 260101)</label>
            <input value={form.studentErpId} onChange={(e) => setForm({ ...form, studentErpId: e.target.value.toUpperCase() })} placeholder="260101" className="font-mono-nums min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Roll No. *</label>
            <input required value={form.rollNo} onChange={(e) => setForm({ ...form, rollNo: e.target.value })} className="font-mono-nums min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Class</label>
            <select value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm">
              {CLASS_LIST.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Section</label>
            <select value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm">
              {SECTIONS.map((s) => <option key={s} value={s}>Section {s}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Fee Type</label>
            <select value={form.feeType} onChange={(e) => setForm({ ...form, feeType: e.target.value as FeeRecord['feeType'] })} className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm">
              {['Tuition', 'Admission', 'Transport', 'Examination', 'Library', 'Annual', 'Other'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Period / Month *</label>
            <input required value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} placeholder="e.g. April 2026" className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Total Amount (₹) *</label>
            <input required type="number" min={0} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="font-mono-nums min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Paid Now (₹)</label>
            <input type="number" min={0} max={form.amount} value={form.paidAmount} onChange={(e) => setForm({ ...form, paidAmount: Number(e.target.value) })} className="font-mono-nums min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Due Date</label>
            <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="font-mono-nums min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Payment Mode</label>
            <select value={form.paymentMode} onChange={(e) => setForm({ ...form, paymentMode: e.target.value as NonNullable<FeeRecord['paymentMode']> })} className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm">
              <option>Cash</option><option>UPI</option><option>Bank Transfer</option><option>Cheque</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Remarks</label>
            <input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Optional note" className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          </div>

          <div className="sm:col-span-3">
            <button type="submit" disabled={saving} className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--navy-deep)] px-6 text-sm font-semibold text-white transition hover:bg-[var(--navy-brand)]">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 text-[#e2b949]" />}
              Save Fee Entry
            </button>
          </div>
        </form>
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student, ERP ID, receipt, month..." className="min-h-[40px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-9 pr-3 text-xs" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['All', 'Paid', 'Partial', 'Pending'] as const).map((st) => (
            <button key={st} type="button" onClick={() => setFilterStatus(st)} className={`min-h-[36px] rounded-md px-3 text-xs font-semibold transition ${filterStatus === st ? 'bg-[var(--navy-deep)] text-white' : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'}`}>
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-primary)]">
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Type / Period</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Paid</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">
                    {loading ? 'Loading fee records...' : 'No fee records found.'}
                  </td>
                </tr>
              ) : (
                filtered.map((f) => (
                  <tr key={f.id} className="hover:bg-[var(--bg-elevated)]/45">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[var(--text-primary)]">{f.studentName}</p>
                      <p className="font-mono-nums text-xs text-[var(--text-muted)]">
                        {f.className}-{f.section} · #{f.rollNo}{f.studentErpId ? ` · ${f.studentErpId}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                      <span className="font-semibold text-[var(--text-primary)]">{f.feeType}</span>
                      <span className="block">{f.period}</span>
                    </td>
                    <td className="font-mono-nums px-4 py-3 font-medium">₹{f.amount.toLocaleString('en-IN')}</td>
                    <td className="font-mono-nums px-4 py-3 font-medium text-emerald-700">₹{f.paidAmount.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${f.status === 'Paid' ? 'bg-emerald-500/15 text-emerald-700' : f.status === 'Partial' ? 'bg-amber-500/15 text-amber-700' : 'bg-rose-500/15 text-rose-700'}`}>
                        {f.status === 'Paid' ? <CheckCircle2 className="h-3.5 w-3.5" /> : f.status === 'Partial' ? <Clock className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
                        {f.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {canEdit && f.status !== 'Paid' && (
                          <button type="button" onClick={() => void handleMarkPaid(f)} className="min-h-[32px] rounded-md bg-emerald-700 px-2.5 text-xs font-semibold text-white">
                            Mark Paid
                          </button>
                        )}
                        <button type="button" onClick={() => setSelectedReceipt(f)} className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-[var(--border-accent)] px-2.5 text-xs font-medium text-[var(--accent-gold)]">
                          <Printer className="h-3.5 w-3.5" /> Receipt
                        </button>
                        {canEdit && (
                          <button type="button" onClick={() => void handleDelete(f.id)} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-rose-500/35 text-rose-500">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Printable Fee Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={() => setSelectedReceipt(null)}>
          <div className="w-full max-w-md rounded-xl border-2 border-[#0F274D] bg-white p-6 text-slate-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="border-b-2 border-[#0F274D] pb-3 text-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#B58927]">Official Fee Receipt</p>
              <p className="font-display mt-0.5 text-xl font-bold text-[#0F274D]">{siteConfig.schoolName}</p>
              <p className="text-xs text-slate-600">CBSE Affiliation No. {siteConfig.affiliationNo}</p>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <Row label="Receipt No." value={selectedReceipt.receiptNo || 'UNPAID'} mono />
              <Row label="Student" value={selectedReceipt.studentName} />
              <Row label="ERP ID" value={selectedReceipt.studentErpId || '—'} mono />
              <Row label="Class & Roll" value={`${selectedReceipt.className}-${selectedReceipt.section} (#${selectedReceipt.rollNo})`} />
              <Row label="Fee Type" value={`${selectedReceipt.feeType} (${selectedReceipt.period})`} />
              <Row label="Total Amount" value={`₹${selectedReceipt.amount.toLocaleString('en-IN')}`} mono />
              <Row label="Amount Paid" value={`₹${selectedReceipt.paidAmount.toLocaleString('en-IN')}`} mono />
              <Row label="Balance Due" value={`₹${Math.max(selectedReceipt.amount - selectedReceipt.paidAmount, 0).toLocaleString('en-IN')}`} mono />
              <Row label="Status" value={selectedReceipt.status} />
              <Row label="Payment Mode" value={selectedReceipt.paymentMode || '—'} />
              <Row label="Date" value={selectedReceipt.paidDate || selectedReceipt.dueDate} mono />
            </div>
            <div className="no-print mt-6 flex gap-2 border-t border-slate-200 pt-4">
              <button type="button" onClick={() => window.print()} className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#0F274D] text-xs font-semibold text-white">
                <Printer className="h-4 w-4" /> Print Receipt
              </button>
              <button type="button" onClick={() => setSelectedReceipt(null)} className="min-h-[40px] rounded-lg border border-slate-300 px-4 text-xs font-medium text-slate-700">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Row: React.FC<{ label: string; value: string; mono?: boolean }> = ({ label, value, mono }) => (
  <div className="flex justify-between gap-4 border-b border-slate-100 py-1.5">
    <span className="text-xs font-medium text-slate-500">{label}</span>
    <span className={`text-right text-xs font-semibold text-slate-900 ${mono ? 'font-mono-nums' : ''}`}>{value}</span>
  </div>
);
