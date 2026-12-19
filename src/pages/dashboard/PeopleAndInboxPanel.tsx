import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Loader2,
  MessageCircle,
  Search,
  RefreshCw,
  Save,
  KeyRound,
  Copy,
  CheckCircle2,
  IdCard,
  Printer,
  Download,
  Sparkles,
  Upload,
  Lock,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CLASS_LIST, SECTIONS } from '../../data/defaultSiteData';
import {
  deleteAdmission,
  deleteFaculty,
  deleteStudent,
  deleteUserProfile,
  fetchAdmissions,
  fetchAllUsers,
  fetchContactMessages,
  fetchStudents,
  provisionErpAccount,
  saveAdmission,
  saveContactMessage,
  saveFaculty,
  saveStudent,
  saveUserProfile,
} from '../../services/schoolService';
import {
  buildNextStaffErpId,
  buildStudentErpId,
  CLASS_BATCH_CODE,
  downloadCsv,
  getNextRollNumber,
  normalizeBatchCode,
  SUBJECT_LIST,
  whatsappLink,
} from '../../lib/erp';
import { humanizeFirestoreError } from '../../lib/firebase';
import { formatIndianDate, makeId } from '../../lib/sanitize';
import type {
  AdmissionInquiry,
  ContactMessage,
  FacultyRecord,
  StudentRecord,
  UserProfile,
  UserRole,
} from '../../types/school';

/* ==================== FACULTY PANEL ==================== */

export const FacultyPanel: React.FC = () => {
  const { facultyList, refreshFaculty, pushToast } = useApp();
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('');
  const [qualification, setQualification] = useState('');
  const [department, setDepartment] = useState('Academics');
  const [subjects, setSubjects] = useState('');
  const [bio, setBio] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const rec: FacultyRecord = {
        id: makeId('fac'),
        name: name.trim(),
        designation: designation.trim(),
        qualification: qualification.trim(),
        department: department.trim(),
        subjects: subjects.split(',').map((s) => s.trim()).filter(Boolean),
        bio: bio.trim(),
        email: email.trim(),
        phone: phone.trim(),
        photoUrl: photoUrl.trim(),
        order: facultyList.length + 1,
      };
      await saveFaculty(rec);
      setName(''); setDesignation(''); setQualification(''); setSubjects(''); setBio(''); setEmail(''); setPhone(''); setPhotoUrl('');
      await refreshFaculty();
      pushToast('Faculty profile added.', 'success');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this faculty profile?')) return;
    try {
      await deleteFaculty(id);
      await refreshFaculty();
      pushToast('Faculty profile removed.', 'info');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Faculty &amp; Staff Directory</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">Profiles added here appear live on the public About page.</p>
      </div>

      <form onSubmit={handleSave} className="grid gap-4 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-6 sm:grid-cols-2">
        <Input label="Full Name" value={name} onChange={setName} required />
        <Input label="Designation" value={designation} onChange={setDesignation} placeholder="PGT Physics / TGT Maths" required />
        <Input label="Qualification" value={qualification} onChange={setQualification} placeholder="M.Sc, B.Ed" required />
        <Input label="Department" value={department} onChange={setDepartment} required />
        <Input label="Subjects Taught (comma separated)" value={subjects} onChange={setSubjects} placeholder="Physics, Mathematics" />
        <Input label="Phone (optional)" value={phone} onChange={setPhone} />
        <Input label="Email (optional)" value={email} onChange={setEmail} />
        <Input label="Photo URL (optional https://)" value={photoUrl} onChange={setPhotoUrl} />
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Short Bio</label>
          <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-sm text-[var(--text-primary)]" />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" disabled={saving} className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-6 text-sm font-semibold text-[var(--accent-gold-contrast)]">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add Faculty Member
          </button>
        </div>
      </form>

      <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5">
        {facultyList.map((f) => (
          <div key={f.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">{f.name}</p>
              <p className="text-xs text-[var(--accent-gold)]">{f.designation} · {f.qualification} · {f.department}</p>
              {f.subjects?.length ? (
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">Subjects: {f.subjects.join(', ')}</p>
              ) : null}
            </div>
            <button type="button" onClick={() => void handleDelete(f.id)} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-rose-500/35 px-3 text-xs text-rose-500">
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ==================== STUDENTS ROSTER PANEL (WITH 260101 ERP GENERATOR + ID CARDS) ==================== */

export const StudentsPanel: React.FC = () => {
  const { siteConfig, pushToast } = useApp();
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('All');
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkSaving, setBulkSaving] = useState(false);
  const [idCardStudent, setIdCardStudent] = useState<StudentRecord | null>(null);

  const [form, setForm] = useState({
    name: '',
    className: 'Class 1',
    batchCode: '01',
    section: 'A',
    rollNo: '1',
    admissionYear: '2026',
    erpId: '260101',
    guardianName: '',
    phone: '',
    bloodGroup: '',
    address: '',
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchStudents();
      setStudents(list);
      const nextRoll = getNextRollNumber(form.admissionYear, form.batchCode, list);
      setForm((prev) => ({
        ...prev,
        rollNo: String(nextRoll),
        erpId: buildStudentErpId(prev.admissionYear, prev.batchCode, nextRoll),
      }));
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pushToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const recalcErp = (year: string, batch: string, roll: string) => {
    return buildStudentErpId(year, batch, roll);
  };

  const handleClassChange = (className: string) => {
    const batch = CLASS_BATCH_CODE[className] || '01';
    const nextRoll = getNextRollNumber(form.admissionYear, batch, students);
    setForm((prev) => ({
      ...prev,
      className,
      batchCode: batch,
      rollNo: String(nextRoll),
      erpId: buildStudentErpId(prev.admissionYear, batch, nextRoll),
    }));
  };

  const handleYearOrBatchChange = (year: string, batch: string) => {
    const normBatch = normalizeBatchCode(batch);
    const nextRoll = getNextRollNumber(year, normBatch, students);
    setForm((prev) => ({
      ...prev,
      admissionYear: year,
      batchCode: normBatch,
      rollNo: String(nextRoll),
      erpId: buildStudentErpId(year, normBatch, nextRoll),
    }));
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalErp = (form.erpId || recalcErp(form.admissionYear, form.batchCode, form.rollNo)).trim().toUpperCase();
    if (students.some((s) => (s.erpId || '').toUpperCase() === finalErp)) {
      pushToast(`ERP ID ${finalErp} already exists. Click Auto Next to pick the next roll.`, 'error');
      return;
    }
    setSaving(true);
    try {
      const rec: StudentRecord = {
        id: `stu_${finalErp.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
        erpId: finalErp,
        name: form.name.trim(),
        className: form.className,
        batchCode: normalizeBatchCode(form.batchCode),
        section: form.section,
        rollNo: String(parseInt(form.rollNo, 10) || form.rollNo),
        admissionYear: form.admissionYear.trim(),
        guardianName: form.guardianName.trim(),
        phone: form.phone.trim(),
        bloodGroup: form.bloodGroup.trim(),
        address: form.address.trim(),
        status: 'Active',
      };
      await saveStudent(rec);
      const nextList = [...students, rec];
      setStudents(nextList);
      const nextRoll = getNextRollNumber(form.admissionYear, form.batchCode, nextList);
      setForm((prev) => ({
        ...prev,
        name: '',
        guardianName: '',
        phone: '',
        bloodGroup: '',
        address: '',
        rollNo: String(nextRoll),
        erpId: buildStudentErpId(prev.admissionYear, prev.batchCode, nextRoll),
      }));
      pushToast(`Student added with ERP ID ${finalErp}!`, 'success');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAutoAssignMissing = async () => {
    const missing = students.filter((s) => !s.erpId || !/^\d{6,7}$/.test(s.erpId.trim()));
    if (missing.length === 0) {
      pushToast('All students already have Year-Batch-Roll ERP IDs!', 'info');
      return;
    }
    if (!window.confirm(`Auto-generate YYBBRR ERP IDs (e.g. 260101) for ${missing.length} student(s)?`)) return;
    setSaving(true);
    try {
      const working = [...students];
      for (const s of missing) {
        const yr = s.admissionYear || form.admissionYear || '2026';
        const batch = s.batchCode || CLASS_BATCH_CODE[s.className] || '01';
        const nextRoll = getNextRollNumber(yr, batch, working);
        const newErp = buildStudentErpId(yr, batch, nextRoll);
        const updated: StudentRecord = { ...s, erpId: newErp, batchCode: batch, rollNo: s.rollNo || String(nextRoll) };
        await saveStudent(updated);
        const idx = working.findIndex((x) => x.id === s.id);
        if (idx >= 0) working[idx] = updated;
      }
      setStudents(working);
      pushToast(`Assigned Year-Batch-Roll ERP IDs to ${missing.length} student(s)!`, 'success');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkImport = async () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      pushToast('Paste at least one student line.', 'info');
      return;
    }
    setBulkSaving(true);
    let added = 0;
    try {
      const working = [...students];
      for (const line of lines) {
        const parts = line.split(/[,\t]+/).map((p) => p.trim());
        const name = parts[0];
        if (!name) continue;
        const guardianName = parts[1] || 'Parent / Guardian';
        const phone = parts[2] || '';
        const explicitRoll = parts[3] ? parseInt(parts[3], 10) : NaN;
        const roll = !Number.isNaN(explicitRoll) && explicitRoll > 0
          ? explicitRoll
          : getNextRollNumber(form.admissionYear, form.batchCode, working);
        const erpId = buildStudentErpId(form.admissionYear, form.batchCode, roll);
        const rec: StudentRecord = {
          id: `stu_${erpId.toLowerCase()}`,
          erpId,
          name,
          className: form.className,
          batchCode: form.batchCode,
          section: form.section,
          rollNo: String(roll),
          admissionYear: form.admissionYear,
          guardianName,
          phone,
          status: 'Active',
        };
        await saveStudent(rec);
        working.push(rec);
        added++;
      }
      setStudents(working);
      setBulkText('');
      setShowBulkPaste(false);
      pushToast(`Imported ${added} student(s) with auto YYBBRR ERP IDs!`, 'success');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setBulkSaving(false);
    }
  };

  const handleExportCsv = () => {
    const headers = ['ERP ID', 'Roll No', 'Name', 'Class', 'Batch', 'Section', 'Year', 'Guardian', 'Phone', 'Blood Group', 'Status'];
    const rows = filtered.map((s) => [s.erpId || '', s.rollNo, s.name, s.className, s.batchCode || '', s.section, s.admissionYear, s.guardianName, s.phone, s.bloodGroup || '', s.status]);
    downloadCsv(`djps-students-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    pushToast('Exported students roster CSV.', 'success');
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this student record?')) return;
    try {
      await deleteStudent(id);
      setStudents((prev) => prev.filter((s) => s.id !== id));
      pushToast('Student removed.', 'info');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((s) => {
        const matchCls = classFilter === 'All' || s.className === classFilter;
        const matchQ =
          !q ||
          s.name.toLowerCase().includes(q) ||
          (s.erpId || '').toLowerCase().includes(q) ||
          s.rollNo.toLowerCase().includes(q) ||
          s.guardianName.toLowerCase().includes(q);
        return matchCls && matchQ;
      })
      .sort((a, b) => (a.erpId || a.rollNo).localeCompare(b.erpId || b.rollNo, undefined, { numeric: true }));
  }, [students, classFilter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Students Roster &amp; ERP IDs</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Automatic <strong className="font-mono-nums text-[var(--navy-deep)]">Year + Batch + Roll</strong> ERP IDs (e.g. <span className="font-mono-nums font-semibold text-[var(--accent-gold)]">260101, 260201, 260301</span>), CSV import &amp; printable ID cards.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setShowBulkPaste((v) => !v)} className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-accent)] bg-[var(--accent-gold-soft)] px-3 text-xs font-semibold text-[var(--navy-deep)]">
            <Upload className="h-3.5 w-3.5 text-[var(--accent-gold)]" /> Bulk Paste Import
          </button>
          <button type="button" onClick={() => void handleAutoAssignMissing()} className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent-gold)]" /> Auto-ID Missing
          </button>
          <button type="button" onClick={handleExportCsv} className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium">
            <Download className="h-3.5 w-3.5 text-[var(--accent-gold)]" /> CSV
          </button>
          <button type="button" onClick={() => void load()} className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs">
            <RefreshCw className={`h-3.5 w-3.5 text-[var(--accent-gold)] ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Bulk CSV Paste Importer */}
      {showBulkPaste && (
        <div className="space-y-3 rounded-xl border-2 border-[var(--navy-deep)]/25 bg-[var(--bg-elevated)] p-5">
          <p className="text-xs font-bold text-[var(--navy-deep)]">
            Bulk Import into {form.className} (Batch {form.batchCode}, Year {form.admissionYear}) — One student per line:
          </p>
          <p className="font-mono-nums text-[11px] text-[var(--text-muted)]">Format: Student Name, Guardian Name, Phone (auto assigns {form.admissionYear.slice(-2)}{form.batchCode}01, {form.admissionYear.slice(-2)}{form.batchCode}02...)</p>
          <textarea
            rows={4}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={'Aarav Sharma, Rajesh Sharma, 9876543210\nAnanya Singh, Sanjay Singh, 9876543211'}
            className="font-mono-nums w-full rounded-lg border border-[var(--border-hairline)] bg-white p-3 text-xs"
          />
          <div className="flex gap-2">
            <button type="button" disabled={bulkSaving} onClick={() => void handleBulkImport()} className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[var(--navy-deep)] px-5 text-xs font-semibold text-white">
              {bulkSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5 text-[#e2b949]" />}
              Import &amp; Generate ERP IDs
            </button>
            <button type="button" onClick={() => setShowBulkPaste(false)} className="min-h-[40px] rounded-lg border border-[var(--border-hairline)] bg-white px-4 text-xs">Cancel</button>
          </div>
        </div>
      )}

      {/* Add Student Form with Live YYBBRR Preview */}
      <form onSubmit={handleAdd} className="grid gap-4 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[var(--navy-deep)] px-4 py-3 text-white">
          <div className="text-xs">
            <p className="font-semibold text-[#f0d07c]">AUTO ERP ID GENERATOR (YEAR + BATCH + ROLL)</p>
            <p className="opacity-85">Year <span className="font-mono-nums font-bold">{form.admissionYear.slice(-2)}</span> + Batch <span className="font-mono-nums font-bold">{normalizeBatchCode(form.batchCode)}</span> + Roll <span className="font-mono-nums font-bold">{String(parseInt(form.rollNo, 10) || 1).padStart(2, '0')}</span></p>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono-nums rounded-md bg-white/15 px-3 py-1.5 text-lg font-bold tracking-wider text-[#f5dd95]">
              {form.erpId || '260101'}
            </span>
            <button
              type="button"
              onClick={() => {
                const nextRoll = getNextRollNumber(form.admissionYear, form.batchCode, students);
                setForm((prev) => ({
                  ...prev,
                  rollNo: String(nextRoll),
                  erpId: buildStudentErpId(prev.admissionYear, prev.batchCode, nextRoll),
                }));
              }}
              className="rounded-md bg-[#B58927] px-2.5 py-1.5 text-[11px] font-bold text-white"
            >
              Auto Next
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Admission Year</label>
          <input value={form.admissionYear} onChange={(e) => handleYearOrBatchChange(e.target.value, form.batchCode)} placeholder="2026" className="font-mono-nums min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Class</label>
          <select value={form.className} onChange={(e) => handleClassChange(e.target.value)} className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm">
            {CLASS_LIST.map((c) => <option key={c} value={c}>{c} (Batch {CLASS_BATCH_CODE[c] || '01'})</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Batch Code (01–99)</label>
          <input value={form.batchCode} onChange={(e) => handleYearOrBatchChange(form.admissionYear, e.target.value)} placeholder="01" className="font-mono-nums min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Roll No.</label>
          <input
            value={form.rollNo}
            onChange={(e) => {
              const r = e.target.value;
              setForm((prev) => ({
                ...prev,
                rollNo: r,
                erpId: buildStudentErpId(prev.admissionYear, prev.batchCode, r),
              }));
            }}
            className="font-mono-nums min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
            required
          />
        </div>

        <Input label="Student Name *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Section</label>
          <select value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm">
            {SECTIONS.map((s) => <option key={s} value={s}>Section {s}</option>)}
          </select>
        </div>
        <Input label="Guardian Name *" value={form.guardianName} onChange={(v) => setForm({ ...form, guardianName: v })} required />
        <Input label="Contact Phone *" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} required />
        <Input label="Blood Group (optional)" value={form.bloodGroup} onChange={(v) => setForm({ ...form, bloodGroup: v })} placeholder="B+" />
        <div className="sm:col-span-2">
          <Input label="Address (optional)" value={form.address} onChange={(v) => setForm({ ...form, address: v })} />
        </div>
        <div className="flex items-end">
          <button type="submit" disabled={saving} className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--navy-deep)] px-5 text-sm font-semibold text-white">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 text-[#e2b949]" />}
            Add Student
          </button>
        </div>
      </form>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search 260101, name, roll, guardian..." className="min-h-[42px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm" />
        </div>
        <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs">
          <option value="All">All Classes ({students.length})</option>
          {CLASS_LIST.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]">
                <th className="px-4 py-3 font-semibold">ERP ID / Roll</th>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">Class &amp; Batch</th>
                <th className="px-4 py-3 font-semibold">Guardian</th>
                <th className="px-4 py-3 font-semibold">Phone</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--text-muted)]">{loading ? 'Loading...' : 'No students added yet.'}</td></tr>
              ) : filtered.map((s) => (
                <tr key={s.id} className="hover:bg-[var(--bg-elevated)]/50">
                  <td className="font-mono-nums px-4 py-3 text-xs">
                    <span className="block text-sm font-bold text-[var(--navy-deep)]">{s.erpId || '—'}</span>
                    <span className="text-[var(--text-muted)]">Roll #{s.rollNo}</span>
                  </td>
                  <td className="px-4 py-3 font-medium text-[var(--text-primary)]">{s.name}</td>
                  <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                    {s.className}-{s.section}
                    {s.batchCode ? <span className="ml-1.5 rounded bg-[var(--accent-gold-soft)] px-1.5 py-0.5 font-mono-nums text-[10px] font-semibold text-[var(--accent-gold)]">B{s.batchCode}</span> : null}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">{s.guardianName}</td>
                  <td className="font-mono-nums px-4 py-3 text-xs text-[var(--text-secondary)]">{s.phone}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button type="button" onClick={() => setIdCardStudent(s)} className="inline-flex min-h-[32px] items-center gap-1 rounded border border-[var(--border-accent)] px-2 text-xs font-medium text-[var(--accent-gold)]" title="Print Student ID Card">
                        <IdCard className="h-3.5 w-3.5" /> ID Card
                      </button>
                      <button type="button" onClick={() => void handleDelete(s.id)} className="inline-flex h-8 w-8 items-center justify-center rounded border border-rose-500/35 text-rose-500">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Printable Official Student ID Card */}
      {idCardStudent && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={() => setIdCardStudent(null)}>
          <div className="w-full max-w-sm overflow-hidden rounded-2xl border-2 border-[#0F274D] bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="bg-[#0F274D] px-5 py-4 text-center text-white">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#f0d07c]">Student Identity Card</p>
              <p className="font-display mt-0.5 text-lg font-bold">{siteConfig.schoolName}</p>
              <p className="text-[10px] text-white/75">CBSE Affiliation No. {siteConfig.affiliationNo} · Chandauli</p>
            </div>
            <div className="space-y-2.5 p-5 text-slate-900">
              <div className="rounded-lg bg-[#FAF8F3] py-2 text-center border border-[#B58927]/40">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">ERP ID</p>
                <p className="font-mono-nums text-2xl font-bold tracking-widest text-[#0F274D]">{idCardStudent.erpId || '—'}</p>
              </div>
              <div className="space-y-1.5 text-xs">
                <p className="flex justify-between border-b border-slate-100 pb-1"><span className="text-slate-500">Name</span><strong className="text-slate-900">{idCardStudent.name}</strong></p>
                <p className="flex justify-between border-b border-slate-100 pb-1"><span className="text-slate-500">Class / Section</span><strong>{idCardStudent.className} - {idCardStudent.section}</strong></p>
                <p className="flex justify-between border-b border-slate-100 pb-1"><span className="text-slate-500">Roll No.</span><strong className="font-mono-nums">{idCardStudent.rollNo}</strong></p>
                <p className="flex justify-between border-b border-slate-100 pb-1"><span className="text-slate-500">Session</span><strong className="font-mono-nums">{idCardStudent.admissionYear}</strong></p>
                <p className="flex justify-between border-b border-slate-100 pb-1"><span className="text-slate-500">Guardian</span><strong>{idCardStudent.guardianName}</strong></p>
                <p className="flex justify-between border-b border-slate-100 pb-1"><span className="text-slate-500">Contact</span><strong className="font-mono-nums">{idCardStudent.phone}</strong></p>
                {idCardStudent.bloodGroup && <p className="flex justify-between"><span className="text-slate-500">Blood Group</span><strong className="text-rose-700">{idCardStudent.bloodGroup}</strong></p>}
              </div>
            </div>
            <div className="no-print flex gap-2 border-t border-slate-200 bg-slate-50 p-3">
              <button type="button" onClick={() => window.print()} className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0F274D] text-xs font-semibold text-white">
                <Printer className="h-3.5 w-3.5" /> Print ID Card
              </button>
              <button type="button" onClick={() => setIdCardStudent(null)} className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-4 text-xs">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ==================== ADMISSIONS INBOX ==================== */

export const AdmissionsInboxPanel: React.FC = () => {
  const { pushToast } = useApp();
  const [items, setItems] = useState<AdmissionInquiry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await fetchAdmissions());
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => { void load(); }, [load]);

  const updateStatus = async (item: AdmissionInquiry, status: AdmissionInquiry['status']) => {
    try {
      const next = { ...item, status };
      await saveAdmission(next);
      setItems((prev) => prev.map((x) => (x.id === item.id ? next : x)));
      pushToast('Status updated.', 'success');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this admission inquiry?')) return;
    try {
      await deleteAdmission(id);
      setItems((prev) => prev.filter((x) => x.id !== id));
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Admissions Inbox</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Inquiries submitted from the public Admission Query page.</p>
        </div>
        <button type="button" onClick={() => void load()} className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] px-3.5 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 text-[var(--accent-gold)] ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5">
        {items.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--text-muted)]">{loading ? 'Loading inquiries...' : 'No admission inquiries received yet.'}</p>
        ) : items.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">{item.studentName}</p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Passed {item.prevClass} ({item.passingYear}) → Seeking <strong className="text-[var(--accent-gold)]">{item.targetClass}</strong>
              </p>
              <p className="font-mono-nums mt-0.5 text-xs text-[var(--text-muted)]">{item.phone} · {formatIndianDate(item.createdAt)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={item.status}
                onChange={(e) => void updateStatus(item, e.target.value as AdmissionInquiry['status'])}
                className="min-h-[36px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 text-xs"
              >
                <option>New</option><option>Contacted</option><option>Enrolled</option><option>Closed</option>
              </select>
              <a
                href={whatsappLink(item.phone, `Namaste, thank you for inquiring about admission for ${item.studentName} (${item.targetClass}) at Divya Jyoti Public School, Chandauli.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-emerald-500/40 px-3 text-xs text-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
              <button type="button" onClick={() => void handleDelete(item.id)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-500/35 text-rose-500">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ==================== CONTACT MESSAGES ==================== */

export const ContactMessagesPanel: React.FC = () => {
  const { pushToast } = useApp();
  const [msgs, setMsgs] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setMsgs(await fetchContactMessages());
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => { void load(); }, [load]);

  const toggle = async (m: ContactMessage) => {
    const next = { ...m, status: m.status === 'Unread' ? ('Resolved' as const) : ('Unread' as const) };
    try {
      await saveContactMessage(next);
      setMsgs((prev) => prev.map((x) => (x.id === m.id ? next : x)));
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Contact Messages</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">Messages sent from the public Contact page.</p>
      </div>
      <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5">
        {msgs.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--text-muted)]">{loading ? 'Loading...' : 'No contact messages yet.'}</p>
        ) : msgs.map((m) => (
          <div key={m.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--text-primary)]">{m.subject} — {m.name}</p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{m.message}</p>
              <p className="font-mono-nums mt-1.5 text-xs text-[var(--text-muted)]">{m.phone || 'No phone'} · {m.email || 'No email'} · {formatIndianDate(m.createdAt)}</p>
            </div>
            <button type="button" onClick={() => void toggle(m)} className="min-h-[36px] rounded-lg border border-[var(--border-accent)] px-3 text-xs font-medium text-[var(--accent-gold)]">
              {m.status === 'Unread' ? 'Mark Resolved' : 'Reopen'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ==================== ERP ID ACCOUNTS & SUBJECT PERMISSIONS (OWNER / ADMIN) ==================== */

export const UserRolesPanel: React.FC = () => {
  const { userRole, pushToast } = useApp();
  const isOwner = userRole === 'owner';
  const [mode, setMode] = useState<'create' | 'link'>('create');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [issuedSlip, setIssuedSlip] = useState<{ erpId: string; password: string; name: string; role: string } | null>(null);
  const [editingPermUser, setEditingPermUser] = useState<UserProfile | null>(null);
  const [customSubject, setCustomSubject] = useState('');

  const [createForm, setCreateForm] = useState<{
    role: UserRole;
    admissionYear: string;
    batchCode: string;
    rollNo: string;
    erpId: string;
    password: string;
    displayName: string;
    phone: string;
    className: string;
    section: string;
    designation: string;
    department: string;
    assignedSubjects: string[];
    assignedClasses: string[];
    autoLinkStudent: boolean;
  }>({
    role: 'student',
    admissionYear: '2026',
    batchCode: '01',
    rollNo: '1',
    erpId: '260101',
    password: '',
    displayName: '',
    phone: '',
    className: 'Class 1',
    section: 'A',
    designation: '',
    department: 'Academics',
    assignedSubjects: [],
    assignedClasses: [],
    autoLinkStudent: true,
  });

  const [linkForm, setLinkForm] = useState<{
    uid: string;
    erpId: string;
    email: string;
    displayName: string;
    role: UserRole;
    className: string;
    department: string;
  }>({
    uid: '',
    erpId: '',
    email: '',
    displayName: '',
    role: 'teacher',
    className: '',
    department: '',
  });

  const computeAutoId = useCallback(
    (role: UserRole, year: string, batch: string, uList: UserProfile[], sList: StudentRecord[]) => {
      if (role === 'student') {
        const nextRoll = getNextRollNumber(year, batch, sList, uList);
        return { rollNo: String(nextRoll), erpId: buildStudentErpId(year, batch, nextRoll) };
      }
      return { rollNo: '', erpId: buildNextStaffErpId(role, year, uList) };
    },
    []
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [uList, sList] = await Promise.all([fetchAllUsers(), fetchStudents()]);
      setUsers(uList);
      setStudents(sList);
      setCreateForm((prev) => ({
        ...prev,
        ...computeAutoId(prev.role, prev.admissionYear, prev.batchCode, uList, sList),
      }));
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast, computeAutoId]);

  useEffect(() => { void load(); }, [load]);

  const toggleCreateSubject = (sub: string) => {
    setCreateForm((prev) => ({
      ...prev,
      assignedSubjects: prev.assignedSubjects.includes(sub)
        ? prev.assignedSubjects.filter((s) => s !== sub)
        : [...prev.assignedSubjects, sub],
    }));
  };

  const toggleCreateClass = (cls: string) => {
    setCreateForm((prev) => ({
      ...prev,
      assignedClasses: prev.assignedClasses.includes(cls)
        ? prev.assignedClasses.filter((c) => c !== cls)
        : [...prev.assignedClasses, cls],
    }));
  };

  const handleCreateErp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createForm.password.length < 6) {
      pushToast('Password must be at least 6 characters.', 'error');
      return;
    }
    setCreating(true);
    try {
      const created = await provisionErpAccount({
        erpId: createForm.erpId,
        password: createForm.password,
        displayName: createForm.displayName,
        role: createForm.role,
        phone: createForm.phone,
        className: createForm.role === 'student' ? createForm.className : '',
        batchCode: createForm.role === 'student' ? normalizeBatchCode(createForm.batchCode) : '',
        admissionYear: createForm.admissionYear,
        section: createForm.role === 'student' ? createForm.section : '',
        rollNo: createForm.role === 'student' ? createForm.rollNo : '',
        designation: createForm.role !== 'student' ? createForm.designation : '',
        department: createForm.role !== 'student' ? createForm.department : '',
        assignedSubjects: createForm.role === 'teacher' || createForm.role === 'faculty' ? createForm.assignedSubjects : [],
        assignedClasses: createForm.role === 'teacher' || createForm.role === 'faculty' ? createForm.assignedClasses : [],
        autoLinkStudent: createForm.autoLinkStudent,
      });
      setIssuedSlip({
        erpId: created.erpId || createForm.erpId.toUpperCase(),
        password: createForm.password,
        name: created.displayName,
        role: created.role,
      });
      const updatedUsers = [...users, created];
      setUsers(updatedUsers);
      setCreateForm((prev) => ({
        ...prev,
        ...computeAutoId(prev.role, prev.admissionYear, prev.batchCode, updatedUsers, students),
        password: '',
        displayName: '',
        phone: '',
        assignedSubjects: [],
        assignedClasses: [],
      }));
      pushToast(`ERP Account ${created.erpId} created!`, 'success');
      await load();
    } catch (err) {
      const msg = err instanceof Error ? err.message : humanizeFirestoreError(err);
      pushToast(msg.includes('email-already-in-use') ? 'That ERP ID already exists. Try clicking Auto Next.' : msg, 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleLinkSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkForm.uid.trim() || !linkForm.email.trim()) {
      pushToast('Enter Firebase Auth UID and email.', 'error');
      return;
    }
    try {
      await saveUserProfile({
        uid: linkForm.uid.trim(),
        erpId: linkForm.erpId.trim().toUpperCase(),
        email: linkForm.email.trim(),
        displayName: linkForm.displayName.trim() || linkForm.email.split('@')[0],
        role: linkForm.role,
        className: linkForm.className.trim(),
        department: linkForm.department.trim(),
        active: true,
      });
      setLinkForm({ uid: '', erpId: '', email: '', displayName: '', role: 'teacher', className: '', department: '' });
      pushToast('User role linked!', 'success');
      await load();
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  const handleSavePermissions = async () => {
    if (!editingPermUser) return;
    try {
      await saveUserProfile(editingPermUser);
      setUsers((prev) => prev.map((x) => (x.uid === editingPermUser.uid ? editingPermUser : x)));
      pushToast(`Updated teaching subjects for ${editingPermUser.displayName}.`, 'success');
      setEditingPermUser(null);
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  const toggleActive = async (u: UserProfile) => {
    const next = { ...u, active: !u.active };
    try {
      await saveUserProfile(next);
      setUsers((prev) => prev.map((x) => (x.uid === u.uid ? next : x)));
      pushToast(`${u.displayName} marked ${next.active ? 'Active' : 'Suspended'}.`, 'info');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  const handleCopySlip = () => {
    if (!issuedSlip) return;
    const text = `DJPS ERP Login\nName: ${issuedSlip.name}\nRole: ${issuedSlip.role.toUpperCase()}\nERP ID: ${issuedSlip.erpId}\nPassword: ${issuedSlip.password}`;
    void navigator.clipboard.writeText(text).then(() => pushToast('Credentials copied to clipboard.', 'success'));
  };

  const filtered = users.filter((u) => {
    const matchRole = roleFilter === 'all' || u.role === roleFilter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      u.displayName.toLowerCase().includes(q) ||
      (u.erpId || '').toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q);
    return matchRole && matchQ;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">ERP IDs, Logins &amp; Subject Permissions</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Issue auto <strong className="font-mono-nums text-[var(--navy-deep)]">260101 / 260201 / 260301</strong> student IDs and restrict each Teacher/Faculty to upload marks <strong>only for their assigned subject(s)</strong>.
          </p>
        </div>
        <div className="flex gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
          <button type="button" onClick={() => setMode('create')} className={`min-h-[36px] rounded-md px-3 text-xs font-semibold ${mode === 'create' ? 'bg-[var(--navy-deep)] text-white' : 'text-[var(--text-secondary)]'}`}>
            + Create ERP Login
          </button>
          <button type="button" onClick={() => setMode('link')} className={`min-h-[36px] rounded-md px-3 text-xs font-semibold ${mode === 'link' ? 'bg-[var(--navy-deep)] text-white' : 'text-[var(--text-secondary)]'}`}>
            Link Existing UID
          </button>
        </div>
      </div>

      {/* One-time Issued Credentials Slip */}
      {issuedSlip && (
        <div className="rounded-xl border-2 border-emerald-600/45 bg-emerald-500/10 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> ERP Account Created — Save / Share Now
              </p>
              <p className="text-sm font-semibold text-[var(--text-primary)]">{issuedSlip.name} ({issuedSlip.role.toUpperCase()})</p>
              <p className="font-mono-nums text-xs text-[var(--text-primary)]">
                ERP ID: <strong>{issuedSlip.erpId}</strong> · Password: <strong>{issuedSlip.password}</strong>
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={handleCopySlip} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-semibold text-white">
                <Copy className="h-3.5 w-3.5" /> Copy Details
              </button>
              <button type="button" onClick={() => setIssuedSlip(null)} className="min-h-[36px] rounded-lg border border-[var(--border-hairline)] px-3 text-xs">Dismiss</button>
            </div>
          </div>
        </div>
      )}

      {mode === 'create' ? (
        <form onSubmit={handleCreateErp} className="grid gap-4 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-6 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Account Role *</label>
            <select
              value={createForm.role}
              onChange={(e) => {
                const nextRole = e.target.value as UserRole;
                setCreateForm((prev) => ({
                  ...prev,
                  role: nextRole,
                  ...computeAutoId(nextRole, prev.admissionYear, prev.batchCode, users, students),
                }));
              }}
              className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
            >
              <option value="student">Student (YYBBRR ID e.g. 260101)</option>
              <option value="teacher">Teacher (Subject-locked Marks)</option>
              <option value="faculty">Faculty (Subject-locked Marks)</option>
              {isOwner && <option value="admin">Admin (Full Marks &amp; ERP Control)</option>}
              {isOwner && <option value="owner">Owner (Full Website + ERP Control)</option>}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">ERP ID * (Auto YYBBRR / Staff)</label>
            <div className="flex gap-2">
              <input
                required
                value={createForm.erpId}
                onChange={(e) => setCreateForm({ ...createForm, erpId: e.target.value.toUpperCase() })}
                placeholder="260101"
                className="font-mono-nums min-h-[44px] flex-1 rounded-lg border border-[var(--border-accent)] bg-[var(--bg-canvas)] px-3 text-sm font-bold text-[var(--navy-deep)]"
              />
              <button
                type="button"
                onClick={() =>
                  setCreateForm((p) => ({
                    ...p,
                    ...computeAutoId(p.role, p.admissionYear, p.batchCode, users, students),
                  }))
                }
                className="rounded-lg bg-[var(--navy-deep)] px-3 text-xs font-semibold text-[#f0d07c]"
              >
                Next
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Initial Password * (min 6 chars)</label>
            <input required minLength={6} type="text" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} placeholder="e.g. Djps@2026" className="font-mono-nums min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
          </div>

          <Input label="Full Name *" value={createForm.displayName} onChange={(v) => setCreateForm({ ...createForm, displayName: v })} required />
          <Input label="Phone (optional)" value={createForm.phone} onChange={(v) => setCreateForm({ ...createForm, phone: v })} />

          {createForm.role === 'student' ? (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Admission Year</label>
                <input
                  value={createForm.admissionYear}
                  onChange={(e) => {
                    const yr = e.target.value;
                    setCreateForm((prev) => ({
                      ...prev,
                      admissionYear: yr,
                      ...computeAutoId('student', yr, prev.batchCode, users, students),
                    }));
                  }}
                  className="font-mono-nums min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Class (Sets Batch Code)</label>
                <select
                  value={createForm.className}
                  onChange={(e) => {
                    const c = e.target.value;
                    const batch = CLASS_BATCH_CODE[c] || '01';
                    setCreateForm((prev) => ({
                      ...prev,
                      className: c,
                      batchCode: batch,
                      ...computeAutoId('student', prev.admissionYear, batch, users, students),
                    }));
                  }}
                  className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
                >
                  {CLASS_LIST.map((c) => <option key={c} value={c}>{c} (Batch {CLASS_BATCH_CODE[c] || '01'})</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Batch Code (01, 02, 03...)</label>
                <input
                  value={createForm.batchCode}
                  onChange={(e) => {
                    const b = e.target.value;
                    setCreateForm((prev) => ({
                      ...prev,
                      batchCode: b,
                      ...computeAutoId('student', prev.admissionYear, b, users, students),
                    }));
                  }}
                  className="font-mono-nums min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Roll No.</label>
                <input
                  value={createForm.rollNo}
                  onChange={(e) => {
                    const r = e.target.value;
                    setCreateForm((prev) => ({
                      ...prev,
                      rollNo: r,
                      erpId: buildStudentErpId(prev.admissionYear, prev.batchCode, r),
                    }));
                  }}
                  className="font-mono-nums min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Section</label>
                <select value={createForm.section} onChange={(e) => setCreateForm({ ...createForm, section: e.target.value })} className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm">
                  {SECTIONS.map((s) => <option key={s} value={s}>Section {s}</option>)}
                </select>
              </div>
              <label className="flex items-center gap-2 self-end pb-2 text-xs text-[var(--text-secondary)]">
                <input type="checkbox" checked={createForm.autoLinkStudent} onChange={(e) => setCreateForm({ ...createForm, autoLinkStudent: e.target.checked })} />
                Auto-add to Students Roster
              </label>
            </>
          ) : (
            <>
              <Input label="Designation" value={createForm.designation} onChange={(v) => setCreateForm({ ...createForm, designation: v })} placeholder="PGT Physics / TGT Maths" />
              <Input label="Department" value={createForm.department} onChange={(v) => setCreateForm({ ...createForm, department: v })} placeholder="Science" />

              {(createForm.role === 'teacher' || createForm.role === 'faculty') && (
                <div className="sm:col-span-2 lg:col-span-3 space-y-3 rounded-lg border border-[var(--border-accent)] bg-[var(--accent-gold-soft)] p-4">
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--navy-deep)]">
                    <Lock className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                    Assign Allowed Marks Subjects (Teacher can ONLY edit these subject marks)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {SUBJECT_LIST.map((sub) => {
                      const active = createForm.assignedSubjects.includes(sub);
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => toggleCreateSubject(sub)}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                            active
                              ? 'bg-[var(--navy-deep)] text-[#f0d07c]'
                              : 'border border-[var(--border-hairline)] bg-white text-[var(--text-secondary)] hover:border-[var(--accent-gold)]'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}{sub}
                        </button>
                      );
                    })}
                  </div>
                  <p className="pt-1 text-[11px] font-semibold text-[var(--navy-deep)]">
                    Optional: Restrict to specific Classes (leave empty = all classes for selected subjects)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {CLASS_LIST.map((cls) => {
                      const active = createForm.assignedClasses.includes(cls);
                      return (
                        <button
                          key={cls}
                          type="button"
                          onClick={() => toggleCreateClass(cls)}
                          className={`rounded-md px-2 py-1 text-[10px] font-semibold transition ${
                            active ? 'bg-[#B58927] text-white' : 'border border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                          }`}
                        >
                          {cls}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          <div className="sm:col-span-2 lg:col-span-3">
            <button type="submit" disabled={creating} className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[var(--navy-deep)] px-6 text-sm font-semibold text-white transition hover:bg-[var(--navy-brand)] disabled:opacity-60">
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4 text-[#e2b949]" />}
              {creating ? 'Creating ERP Account...' : `Create ERP Account (${createForm.erpId})`}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleLinkSave} className="grid gap-4 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-6 sm:grid-cols-2">
          <Input label="Firebase Auth UID" value={linkForm.uid} onChange={(v) => setLinkForm({ ...linkForm, uid: v })} placeholder="Copy from Firebase Auth Console" required />
          <Input label="ERP ID (optional)" value={linkForm.erpId} onChange={(v) => setLinkForm({ ...linkForm, erpId: v.toUpperCase() })} placeholder="26T001" />
          <Input label="Email" value={linkForm.email} onChange={(v) => setLinkForm({ ...linkForm, email: v })} required />
          <Input label="Display Name" value={linkForm.displayName} onChange={(v) => setLinkForm({ ...linkForm, displayName: v })} required />
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Assigned Role</label>
            <select value={linkForm.role} onChange={(e) => setLinkForm({ ...linkForm, role: e.target.value as UserRole })} className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm">
              <option value="owner">Owner (Full Access + CMS + Roles)</option>
              <option value="admin">Admin (ERP + Fees + All Marks + Notices)</option>
              <option value="teacher">Teacher (Attendance + Subject Marks + Materials)</option>
              <option value="faculty">Faculty (Subject Marks + Materials + Roster)</option>
              <option value="student">Student (Personal ERP Portal)</option>
            </select>
          </div>
          <Input label="Class / Department" value={linkForm.className} onChange={(v) => setLinkForm({ ...linkForm, className: v })} placeholder="e.g. Class 10" />
          <div className="sm:col-span-2">
            <button type="submit" className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--navy-deep)] px-6 text-sm font-semibold text-white">
              <Save className="h-4 w-4 text-[#e2b949]" /> Save Role Mapping
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter */}
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search ERP ID (260101), name, or email..." className="min-h-[42px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm" />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs">
          <option value="all">All Roles</option>
          <option value="student">Students</option>
          <option value="teacher">Teachers</option>
          <option value="faculty">Faculty</option>
          <option value="admin">Admins</option>
          <option value="owner">Owners</option>
        </select>
        <button type="button" onClick={() => void load()} className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 text-[var(--accent-gold)] ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Directory */}
      <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5">
        {filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--text-muted)]">{loading ? 'Loading ERP accounts...' : 'No ERP accounts found yet.'}</p>
        ) : filtered.map((u) => (
          <div key={u.uid} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {u.displayName}{' '}
                <span className={`ml-2 inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase ${u.active ? 'bg-emerald-500/15 text-emerald-700' : 'bg-rose-500/15 text-rose-700'}`}>
                  {u.active ? 'Active' : 'Suspended'}
                </span>
              </p>
              <p className="font-mono-nums mt-0.5 text-xs text-[var(--accent-gold)]">
                {u.erpId ? `ERP: ${u.erpId} · ` : ''}Role: {u.role.toUpperCase()} {u.className ? `· ${u.className}${u.section ? `-${u.section}` : ''}` : ''}
              </p>
              {(u.role === 'teacher' || u.role === 'faculty') && (
                <p className="mt-1 text-[11px] text-[var(--navy-deep)]">
                  <Lock className="mr-1 inline h-3 w-3 text-[var(--accent-gold)]" />
                  Subjects:{' '}
                  <strong>{u.assignedSubjects?.length ? u.assignedSubjects.join(', ') : 'None assigned (marks locked)'}</strong>
                  {u.assignedClasses?.length ? ` · Classes: ${u.assignedClasses.join(', ')}` : ''}
                </p>
              )}
              <p className="font-mono-nums text-[11px] text-[var(--text-muted)]">{u.email}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(u.role === 'teacher' || u.role === 'faculty') && (
                <button
                  type="button"
                  onClick={() => setEditingPermUser({ ...u, assignedSubjects: u.assignedSubjects || [], assignedClasses: u.assignedClasses || [] })}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--border-accent)] bg-[var(--accent-gold-soft)] px-3 text-xs font-semibold text-[var(--navy-deep)]"
                >
                  <Lock className="h-3 w-3 text-[var(--accent-gold)]" /> Subjects
                </button>
              )}
              {isOwner && (
                <select
                  value={u.role}
                  onChange={(e) => {
                    const next = { ...u, role: e.target.value as UserRole };
                    void saveUserProfile(next).then(() => {
                      setUsers((prev) => prev.map((x) => (x.uid === u.uid ? next : x)));
                      pushToast(`Updated ${u.displayName} to ${next.role}.`, 'success');
                    });
                  }}
                  className="min-h-[36px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 text-xs"
                >
                  <option value="owner">owner</option>
                  <option value="admin">admin</option>
                  <option value="teacher">teacher</option>
                  <option value="faculty">faculty</option>
                  <option value="student">student</option>
                </select>
              )}
              <button type="button" onClick={() => void toggleActive(u)} className="min-h-[36px] rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium hover:border-[var(--border-accent)]">
                {u.active ? 'Suspend' : 'Activate'}
              </button>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    if (!window.confirm(`Remove role mapping for ${u.displayName}?`)) return;
                    void deleteUserProfile(u.uid).then(() => {
                      setUsers((prev) => prev.filter((x) => x.uid !== u.uid));
                      pushToast('Profile mapping removed.', 'info');
                    });
                  }}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-500/35 text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Edit Subject & Class Permissions Modal for Teacher / Faculty */}
      {editingPermUser && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={() => setEditingPermUser(null)}>
          <div className="w-full max-w-lg rounded-xl border-2 border-[#0F274D] bg-white p-6 text-slate-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#B58927]">Marks Upload Permission</p>
                <h3 className="font-display text-xl font-bold text-[#0F274D]">{editingPermUser.displayName}</h3>
                <p className="font-mono-nums text-xs text-slate-500">ERP: {editingPermUser.erpId || '—'} · {editingPermUser.role.toUpperCase()}</p>
              </div>
              <button type="button" onClick={() => setEditingPermUser(null)} className="rounded p-1 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700">Assigned Subjects (marks editable ONLY for these):</p>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(new Set([...SUBJECT_LIST, ...(editingPermUser.assignedSubjects || [])])).map((sub) => {
                    const active = (editingPermUser.assignedSubjects || []).includes(sub);
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => {
                          const curr = editingPermUser.assignedSubjects || [];
                          setEditingPermUser({
                            ...editingPermUser,
                            assignedSubjects: active ? curr.filter((x) => x !== sub) : [...curr, sub],
                          });
                        }}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${active ? 'bg-[#0F274D] text-[#f0d07c]' : 'border border-slate-300 bg-slate-50 text-slate-700'}`}
                      >
                        {active ? '✓ ' : '+ '}{sub}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex gap-2">
                  <input value={customSubject} onChange={(e) => setCustomSubject(e.target.value)} placeholder="Add custom subject..." className="min-h-[36px] flex-1 rounded-md border border-slate-300 px-3 text-xs" />
                  <button
                    type="button"
                    onClick={() => {
                      const val = customSubject.trim();
                      if (!val) return;
                      const curr = editingPermUser.assignedSubjects || [];
                      if (!curr.includes(val)) setEditingPermUser({ ...editingPermUser, assignedSubjects: [...curr, val] });
                      setCustomSubject('');
                    }}
                    className="rounded-md bg-[#B58927] px-3 text-xs font-semibold text-white"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700">Optional Class Restriction (empty = all classes):</p>
                <div className="flex flex-wrap gap-1.5">
                  {CLASS_LIST.map((cls) => {
                    const active = (editingPermUser.assignedClasses || []).includes(cls);
                    return (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => {
                          const curr = editingPermUser.assignedClasses || [];
                          setEditingPermUser({
                            ...editingPermUser,
                            assignedClasses: active ? curr.filter((x) => x !== cls) : [...curr, cls],
                          });
                        }}
                        className={`rounded-md px-2 py-1 text-[10px] font-semibold ${active ? 'bg-[#B58927] text-white' : 'border border-slate-300 bg-slate-50 text-slate-700'}`}
                      >
                        {cls}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 flex gap-2 border-t border-slate-200 pt-4">
              <button type="button" onClick={() => void handleSavePermissions()} className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#0F274D] text-xs font-semibold text-white">
                <Save className="h-4 w-4 text-[#f0d07c]" /> Save Subject Permissions
              </button>
              <button type="button" onClick={() => setEditingPermUser(null)} className="min-h-[42px] rounded-lg border border-slate-300 px-4 text-xs">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Input: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
}> = ({ label, value, onChange, placeholder, required }) => (
  <div>
    <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">{label}</label>
    <input
      type="text"
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
    />
  </div>
);
