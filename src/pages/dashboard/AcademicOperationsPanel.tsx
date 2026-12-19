import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Save, ExternalLink, Loader2, CheckCheck, Download, MessageCircle, Lock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CLASS_LIST, SECTIONS } from '../../data/defaultSiteData';
import {
  deleteStudyMaterial,
  fetchAttendance,
  fetchRecentAttendance,
  fetchStudents,
  fetchStudyMaterials,
  fetchTimetable,
  saveAttendance,
  saveStudyMaterial,
  saveTimetableEntry,
  saveUserProfile,
} from '../../services/schoolService';
import { downloadCsv, SUBJECT_LIST, whatsappLink } from '../../lib/erp';
import { humanizeFirestoreError } from '../../lib/firebase';
import { formatIndianDate, isValidHttpUrl, makeId, safeExternalUrl } from '../../lib/sanitize';
import type {
  AttendanceStatus,
  StudentRecord,
  StudyMaterial,
  TimetableEntry,
  UserRole,
} from '../../types/school';

export { ResultsPanel } from './ResultsPanel';

const DAYS: TimetableEntry['day'][] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/* ==================== ATTENDANCE ==================== */

export const AttendancePanel: React.FC<{ role: UserRole }> = ({ role }) => {
  const { userProfile, pushToast } = useApp();
  const [cls, setCls] = useState(userProfile?.className || 'Class 10');
  const [section, setSection] = useState(userProfile?.section || 'A');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [studentHistory, setStudentHistory] = useState<{ date: string; status: AttendanceStatus }[]>([]);
  const [saving, setSaving] = useState(false);
  const canEdit = role !== 'student';

  const load = useCallback(async () => {
    try {
      if (role === 'student') {
        const sheets = await fetchRecentAttendance(90);
        const myKey = userProfile?.erpId
          ? `stu_${userProfile.erpId.toLowerCase().replace(/[^a-z0-9]/g, '_')}`
          : '';
        const history: { date: string; status: AttendanceStatus }[] = [];
        sheets.forEach((sheet) => {
          const val = (myKey && sheet.records[myKey]) || (userProfile?.uid && sheet.records[userProfile.uid]);
          if (val) history.push({ date: sheet.date, status: val });
        });
        setStudentHistory(history);
        return;
      }
      const [allStu, existing] = await Promise.all([
        fetchStudents(),
        fetchAttendance(`${cls}_${section}_${date}`),
      ]);
      const matching = allStu.filter((s) => s.className === cls && s.section === section);
      setStudents(matching);
      if (existing) {
        setStatuses(existing.records);
      } else {
        const init: Record<string, AttendanceStatus> = {};
        matching.forEach((s) => { init[s.id] = 'present'; });
        setStatuses(init);
      }
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  }, [cls, section, date, role, userProfile, pushToast]);

  useEffect(() => { void load(); }, [load]);

  const handleMarkAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    students.forEach((s) => { next[s.id] = 'present'; });
    setStatuses(next);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveAttendance({
        id: `${cls}_${section}_${date}`,
        className: cls,
        section,
        date,
        records: statuses,
        markedBy: userProfile?.displayName || 'Staff',
        updatedAt: Date.now(),
      });
      pushToast(`Attendance saved for ${cls}-${section} (${date}).`, 'success');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (role === 'student') {
    const total = studentHistory.length;
    const present = studentHistory.filter((h) => h.status === 'present').length;
    const late = studentHistory.filter((h) => h.status === 'late').length;
    const absent = studentHistory.filter((h) => h.status === 'absent').length;
    const pct = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return (
      <div className="space-y-6">
        <div className="border-b border-[var(--border-hairline)] pb-5">
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">My Attendance</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Live attendance record for ERP ID <strong className="font-mono-nums text-[var(--accent-gold)]">{userProfile?.erpId || userProfile?.email}</strong>.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          {[
            { label: 'Attendance %', value: `${pct}%`, cls: 'text-[var(--text-primary)]' },
            { label: 'Present Days', value: present, cls: 'text-emerald-700' },
            { label: 'Late Days', value: late, cls: 'text-amber-700' },
            { label: 'Absent Days', value: absent, cls: 'text-rose-700' },
          ].map((k) => (
            <div key={k.label} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <p className="text-xs font-medium text-[var(--text-muted)]">{k.label}</p>
              <p className={`font-mono-nums mt-1 text-3xl font-bold ${k.cls}`}>{k.value}</p>
            </div>
          ))}
        </div>
        <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5">
          {studentHistory.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--text-muted)]">No attendance sheets marked for your ERP ID yet.</p>
          ) : (
            studentHistory.map((h) => (
              <div key={h.date} className="flex items-center justify-between py-3 text-sm">
                <span className="font-mono-nums text-[var(--text-primary)]">{h.date}</span>
                <span className={`rounded px-2.5 py-0.5 text-xs font-semibold capitalize ${
                  h.status === 'present' ? 'bg-emerald-500/15 text-emerald-700' :
                  h.status === 'absent' ? 'bg-rose-500/15 text-rose-700' :
                  'bg-amber-500/15 text-amber-700'
                }`}>{h.status}</span>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  const presentCount = Object.values(statuses).filter((v) => v === 'present').length;
  const absentCount = Object.values(statuses).filter((v) => v === 'absent').length;

  const handleExportCsv = () => {
    const headers = ['ERP ID', 'Roll No', 'Student Name', 'Class', 'Section', 'Date', 'Status', 'Guardian Phone'];
    const rows = students.map((s) => [s.erpId || '', s.rollNo, s.name, s.className, s.section, date, statuses[s.id] || 'present', s.phone]);
    downloadCsv(`djps-attendance-${cls}-${section}-${date}.csv`, headers, rows);
    pushToast('Attendance sheet exported to CSV.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Attendance</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Daily attendance sheet with CSV export and one-click parent WhatsApp alerts for absentees.</p>
        </div>
        {canEdit && students.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleExportCsv} className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium">
              <Download className="h-3.5 w-3.5 text-[var(--accent-gold)]" /> Export CSV
            </button>
            <button type="button" onClick={handleMarkAllPresent} className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[var(--border-accent)] px-4 text-xs font-semibold text-[var(--accent-gold)]">
              <CheckCheck className="h-4 w-4" /> Mark All Present
            </button>
            <button type="button" onClick={() => void handleSave()} disabled={saving} className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[var(--navy-deep)] px-5 text-xs font-semibold text-white">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 text-[#e2b949]" />} Save Sheet
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <select value={cls} onChange={(e) => setCls(e.target.value)} className="min-h-[44px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)]">
          {CLASS_LIST.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={section} onChange={(e) => setSection(e.target.value)} className="min-h-[44px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)]">
          {SECTIONS.map((s) => <option key={s} value={s}>Section {s}</option>)}
        </select>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="font-mono-nums min-h-[44px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)]" />
        <div className="ml-auto flex items-center gap-4 text-xs text-[var(--text-secondary)]">
          <span className="font-mono-nums font-semibold text-emerald-700">Present: {presentCount}</span>
          <span className="font-mono-nums font-semibold text-rose-700">Absent: {absentCount}</span>
        </div>
      </div>

      <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5">
        {students.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--text-muted)]">
            No students found in {cls}-{section}. Add students in the Students Roster first.
          </p>
        ) : students.map((s) => {
          const st = statuses[s.id] || 'present';
          return (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {s.erpId && <span className="font-mono-nums mr-2 text-xs font-semibold text-[var(--accent-gold)]">{s.erpId}</span>}
                  <span className="font-mono-nums mr-2 text-xs text-[var(--text-muted)]">#{s.rollNo}</span>
                  {s.name}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['present', 'absent', 'late'] as AttendanceStatus[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setStatuses((prev) => ({ ...prev, [s.id]: opt }))}
                    className={`min-h-[34px] rounded-md px-3 text-xs font-medium capitalize transition ${
                      st === opt
                        ? opt === 'present'
                          ? 'bg-emerald-600 text-white'
                          : opt === 'absent'
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-600 text-white'
                        : 'border border-[var(--border-hairline)] text-[var(--text-muted)]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
                {st === 'absent' && s.phone && (
                  <a
                    href={whatsappLink(
                      s.phone,
                      `Namaste, this is Divya Jyoti Public School. ${s.name} (${s.className}-${s.section}${s.erpId ? `, ERP: ${s.erpId}` : ''}) is marked ABSENT on ${date}. Please contact the school office if needed.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-emerald-600/40 bg-emerald-500/10 px-2.5 text-[11px] font-semibold text-emerald-700"
                    title="Send Absent alert to parent on WhatsApp"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Alert Parent
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ==================== STUDY MATERIALS ==================== */

export const MaterialsPanel: React.FC<{ role: UserRole }> = ({ role }) => {
  const { userProfile, pushToast } = useApp();
  const [items, setItems] = useState<StudyMaterial[]>([]);
  const [filterCls, setFilterCls] = useState('All');
  const [form, setForm] = useState({
    title: '',
    className: 'Class 10',
    subject: userProfile?.assignedSubjects?.[0] || '',
    type: 'Notes' as StudyMaterial['type'],
    description: '',
    linkUrl: '',
    dueDate: '',
  });
  const canEdit = role !== 'student';

  const load = useCallback(async () => {
    try {
      setItems(await fetchStudyMaterials());
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  }, [pushToast]);

  useEffect(() => { void load(); }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.linkUrl.trim() && !isValidHttpUrl(form.linkUrl)) {
      pushToast('Resource link must start with https:// or http://', 'error');
      return;
    }
    try {
      await saveStudyMaterial({
        id: makeId('mat'),
        title: form.title.trim(),
        className: form.className,
        subject: form.subject.trim(),
        type: form.type,
        description: form.description.trim(),
        linkUrl: form.linkUrl.trim(),
        dueDate: form.dueDate || undefined,
        uploadedBy: userProfile?.displayName || 'Faculty',
        createdAt: Date.now(),
      });
      setForm({ ...form, title: '', subject: userProfile?.assignedSubjects?.[0] || '', description: '', linkUrl: '', dueDate: '' });
      pushToast('Study material shared!', 'success');
      await load();
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this material?')) return;
    await deleteStudyMaterial(id);
    setItems((prev) => prev.filter((x) => x.id !== id));
  };

  const visible = filterCls === 'All' ? items : items.filter((i) => i.className === filterCls);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Study Materials &amp; Homework</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Notes, homework sheets, due dates, question banks, and class circulars.</p>
        </div>
        <select value={filterCls} onChange={(e) => setFilterCls(e.target.value)} className="min-h-[40px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)]">
          <option value="All">All Classes</option>
          {CLASS_LIST.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {canEdit && (
        <form onSubmit={handleAdd} className="grid gap-4 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-6 sm:grid-cols-2">
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Material title" className="min-h-[44px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)]" />
          <input list="mat-subjects" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Subject (e.g. Science)" className="min-h-[44px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)]" />
          <datalist id="mat-subjects">{SUBJECT_LIST.map((s) => <option key={s} value={s} />)}</datalist>
          <select value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} className="min-h-[44px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]">
            {CLASS_LIST.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as StudyMaterial['type'] })} className="min-h-[44px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]">
            <option>Notes</option><option>Homework</option><option>Assignment</option><option>Question Bank</option><option>Circular</option>
          </select>
          <input value={form.linkUrl} onChange={(e) => setForm({ ...form, linkUrl: e.target.value })} placeholder="Optional PDF / Drive URL (https://...)" className="min-h-[44px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)]" />
          <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} title="Optional homework due date" className="font-mono-nums min-h-[44px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)]" />
          <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Instructions or summary..." className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-sm text-[var(--text-primary)] sm:col-span-2" />
          <div className="sm:col-span-2">
            <button type="submit" className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-6 text-sm font-semibold text-[var(--accent-gold-contrast)]">
              <Plus className="h-4 w-4" /> Publish Material
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {visible.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-muted)]">No study materials posted yet.</div>
        ) : visible.map((m) => (
          <div key={m.id} className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-[var(--accent-gold)]">{m.className} · {m.subject} · {m.type}</p>
              <h3 className="mt-0.5 text-base font-semibold text-[var(--text-primary)]">{m.title}</h3>
              {m.description && <p className="mt-1 text-sm text-[var(--text-secondary)]">{m.description}</p>}
              <p className="font-mono-nums mt-2 text-xs text-[var(--text-muted)]">
                By {m.uploadedBy} · {formatIndianDate(m.createdAt)}
                {m.dueDate ? ` · Due: ${m.dueDate}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {m.linkUrl && (
                <a href={safeExternalUrl(m.linkUrl)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-accent)] px-3.5 text-xs font-medium text-[var(--accent-gold)]">
                  Open <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {canEdit && (
                <button type="button" onClick={() => void handleDelete(m.id)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-500/35 text-rose-500">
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

/* ==================== TIMETABLE ==================== */

export const TimetablePanel: React.FC<{ role: UserRole }> = ({ role }) => {
  const { pushToast } = useApp();
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [cls, setCls] = useState('Class 10');
  const [section, setSection] = useState('A');
  const [day, setDay] = useState<TimetableEntry['day']>('Monday');
  const [periods, setPeriods] = useState([{ time: '08:00 – 08:45', subject: 'Assembly / English', teacher: '' }]);
  const canEdit = role !== 'student';

  const load = useCallback(async () => {
    try {
      const list = await fetchTimetable();
      setEntries(list);
      const match = list.find((e) => e.className === cls && e.section === section && e.day === day);
      if (match) setPeriods(match.periods);
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  }, [cls, section, day, pushToast]);

  useEffect(() => { void load(); }, [load]);

  const handleSave = async () => {
    try {
      const entry: TimetableEntry = { id: `${cls}_${section}_${day}`, className: cls, section, day, periods };
      await saveTimetableEntry(entry);
      setEntries((prev) => [...prev.filter((x) => x.id !== entry.id), entry]);
      pushToast(`Timetable saved for ${cls}-${section} (${day}).`, 'success');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Class Timetable</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Weekly schedule per class and section.</p>
        </div>
        {canEdit && (
          <button type="button" onClick={() => void handleSave()} className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-5 text-xs font-semibold text-[var(--accent-gold-contrast)]">
            <Save className="h-4 w-4" /> Save Day
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <select value={cls} onChange={(e) => setCls(e.target.value)} className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]">{CLASS_LIST.map((c) => <option key={c} value={c}>{c}</option>)}</select>
        <select value={section} onChange={(e) => setSection(e.target.value)} className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]">{SECTIONS.map((s) => <option key={s} value={s}>Section {s}</option>)}</select>
        <select value={day} onChange={(e) => setDay(e.target.value as TimetableEntry['day'])} className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]">{DAYS.map((d) => <option key={d} value={d}>{d}</option>)}</select>
      </div>

      <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        {periods.map((p, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[150px_1fr_1fr_auto]">
            <input disabled={!canEdit} value={p.time} onChange={(e) => { const n = [...periods]; n[i] = { ...p, time: e.target.value }; setPeriods(n); }} placeholder="Time" className="font-mono-nums min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]" />
            <input disabled={!canEdit} value={p.subject} onChange={(e) => { const n = [...periods]; n[i] = { ...p, subject: e.target.value }; setPeriods(n); }} placeholder="Subject" className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]" />
            <input disabled={!canEdit} value={p.teacher} onChange={(e) => { const n = [...periods]; n[i] = { ...p, teacher: e.target.value }; setPeriods(n); }} placeholder="Teacher name" className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]" />
            {canEdit && (
              <button type="button" onClick={() => setPeriods(periods.filter((_, idx) => idx !== i))} className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-rose-500/35 text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button>
            )}
          </div>
        ))}
        {canEdit && (
          <button type="button" onClick={() => setPeriods([...periods, { time: '08:45 – 09:30', subject: '', teacher: '' }])} className="text-xs font-medium text-[var(--accent-gold)] hover:underline">+ Add Period</button>
        )}
      </div>
      <p className="text-xs text-[var(--text-muted)]">Saved day schedules in database: <span className="font-mono-nums">{entries.length}</span></p>
    </div>
  );
};

/* ==================== MY PROFILE ==================== */

export const MyProfilePanel: React.FC = () => {
  const { userProfile, refreshUserProfile, pushToast } = useApp();
  const [name, setName] = useState(userProfile?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [className, setClassName] = useState(userProfile?.className || '');
  const [department, setDepartment] = useState(userProfile?.department || '');
  const [saving, setSaving] = useState(false);

  if (!userProfile) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveUserProfile({
        ...userProfile,
        displayName: name.trim() || userProfile.displayName,
        phone: phone.trim(),
        className: className.trim(),
        department: department.trim(),
      });
      await refreshUserProfile();
      pushToast('Profile updated!', 'success');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">My ERP Profile</h1>
        <p className="font-mono-nums mt-1 text-xs text-[var(--accent-gold)]">
          {userProfile.erpId ? `ERP ID: ${userProfile.erpId} · ` : ''}Role: {userProfile.role.toUpperCase()} · {userProfile.email}
        </p>
      </div>

      {(userProfile.role === 'teacher' || userProfile.role === 'faculty') && (
        <div className="rounded-xl border border-[var(--border-accent)] bg-[var(--accent-gold-soft)] p-4 text-xs text-[var(--navy-deep)]">
          <p className="inline-flex items-center gap-1.5 font-semibold">
            <Lock className="h-3.5 w-3.5 text-[var(--accent-gold)]" /> Authorized Teaching Permissions (Managed by Owner/Admin)
          </p>
          <p className="mt-1">
            Subjects: <strong>{userProfile.assignedSubjects?.length ? userProfile.assignedSubjects.join(', ') : 'None assigned yet'}</strong>
          </p>
          <p className="mt-0.5">
            Classes: <strong>{userProfile.assignedClasses?.length ? userProfile.assignedClasses.join(', ') : 'All classes (for assigned subjects)'}</strong>
          </p>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Display Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)]" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Phone</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className="font-mono-nums min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)]" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Class (optional)</label>
            <input value={className} onChange={(e) => setClassName(e.target.value)} className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)]" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Department (optional)</label>
            <input value={department} onChange={(e) => setDepartment(e.target.value)} className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)]" />
          </div>
        </div>
        <div className="pt-2">
          <button type="submit" disabled={saving} className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--navy-deep)] px-6 text-sm font-semibold text-white">
            <Save className="h-4 w-4 text-[#e2b949]" /> Save Profile
          </button>
        </div>
      </form>
    </div>
  );
};
