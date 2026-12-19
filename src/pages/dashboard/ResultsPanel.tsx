import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Save,
  Trash2,
  Printer,
  Lock,
  Unlock,
  Download,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  Trophy,
  BookOpen,
  TableProperties,
  UserPlus,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CLASS_LIST, SECTIONS } from '../../data/defaultSiteData';
import {
  deleteResult,
  fetchResults,
  fetchStudents,
  saveResult,
  upsertSubjectMarksForStudent,
} from '../../services/schoolService';
import {
  canEditClass,
  canEditSubject,
  downloadCsv,
  makeResultDocId,
  SUBJECT_LIST,
} from '../../lib/erp';
import { humanizeFirestoreError } from '../../lib/firebase';
import { gradeFromPercent } from '../../lib/sanitize';
import type { ExamResult, StudentRecord, SubjectMark, UserRole } from '../../types/school';

const EXAM_PRESETS = [
  'Unit Test 1',
  'Half-Yearly Examination',
  'Unit Test 2',
  'Pre-Board Examination',
  'Annual Examination',
];

const TERM_PRESETS = ['Term 1', 'Term 2', 'Annual'];

export const ResultsPanel: React.FC<{ role: UserRole }> = ({ role }) => {
  const { userProfile, siteConfig, pushToast } = useApp();
  const isAdminOrOwner = role === 'owner' || role === 'admin';
  const isTeacherOrFaculty = role === 'teacher' || role === 'faculty';
  const canEdit = isAdminOrOwner || isTeacherOrFaculty;

  const assignedSubjects = useMemo(
    () => (userProfile?.assignedSubjects || []).filter(Boolean),
    [userProfile]
  );
  const assignedClasses = useMemo(
    () => (userProfile?.assignedClasses || []).filter(Boolean),
    [userProfile]
  );

  // What subjects can this user actually enter marks for?
  const availableSubjects = useMemo(() => {
    if (isAdminOrOwner) return SUBJECT_LIST;
    return assignedSubjects;
  }, [isAdminOrOwner, assignedSubjects]);

  const availableClasses = useMemo(() => {
    if (isAdminOrOwner || assignedClasses.length === 0) return CLASS_LIST;
    return CLASS_LIST.filter((c) => assignedClasses.includes(c));
  }, [isAdminOrOwner, assignedClasses]);

  const [entryMode, setEntryMode] = useState<'bulk' | 'single'>('bulk');
  const [results, setResults] = useState<ExamResult[]>([]);
  const [roster, setRoster] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Shared selector for bulk upload & filtering
  const [cls, setCls] = useState('Class 10');
  const [section, setSection] = useState('A');
  const [examName, setExamName] = useState('Half-Yearly Examination');
  const [term, setTerm] = useState('Term 1');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [bulkMaxMarks, setBulkMaxMarks] = useState<number>(100);
  const [bulkMarks, setBulkMarks] = useState<Record<string, string>>({});

  // Single-student entry state
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [studentErpId, setStudentErpId] = useState('');
  const [studentName, setStudentName] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [remarks, setRemarks] = useState('');
  const [singleObtained, setSingleObtained] = useState<string>('');
  const [singleMax, setSingleMax] = useState<number>(100);
  const [adminMarksRows, setAdminMarksRows] = useState<SubjectMark[]>([
    { subject: 'English', obtained: 0, maxMarks: 100 },
    { subject: 'Mathematics', obtained: 0, maxMarks: 100 },
    { subject: 'Science', obtained: 0, maxMarks: 100 },
  ]);

  // View filters & print modal
  const [viewFilterCls, setViewFilterCls] = useState('All');
  const [viewFilterExam, setViewFilterExam] = useState('All');
  const [printCard, setPrintCard] = useState<ExamResult | null>(null);

  // Keep selected class/subject locked to valid choices
  useEffect(() => {
    if (availableClasses.length > 0 && !availableClasses.includes(cls)) {
      setCls(availableClasses[0]);
    }
  }, [availableClasses, cls]);

  useEffect(() => {
    if (availableSubjects.length > 0 && !availableSubjects.includes(selectedSubject)) {
      setSelectedSubject(availableSubjects[0]);
    }
  }, [availableSubjects, selectedSubject]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rows, stu] = await Promise.all([
        fetchResults(),
        canEdit ? fetchStudents() : Promise.resolve([]),
      ]);
      if (role === 'student') {
        const myErp = (userProfile?.erpId || '').toUpperCase();
        const myRoll = (userProfile?.rollNo || '').trim().toLowerCase();
        setResults(
          rows.filter((r) => {
            if (r.published === false) return false;
            return (
              (userProfile?.uid && r.studentUid === userProfile.uid) ||
              (myErp && r.studentErpId?.toUpperCase() === myErp) ||
              (myRoll && r.rollNo.toLowerCase() === myRoll && r.className === userProfile?.className)
            );
          })
        );
      } else {
        setResults(rows);
      }
      setRoster(stu);
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [canEdit, role, userProfile, pushToast]);

  useEffect(() => {
    void load();
  }, [load]);

  // Students in currently chosen class & section
  const classStudents = useMemo(
    () =>
      roster
        .filter((s) => s.className === cls && s.section === section)
        .sort((a, b) => {
          const na = parseInt(a.rollNo, 10) || 0;
          const nb = parseInt(b.rollNo, 10) || 0;
          return na - nb || a.name.localeCompare(b.name);
        }),
    [roster, cls, section]
  );

  // Pre-fill existing marks for bulk grid when class/section/exam/term/subject changes
  useEffect(() => {
    if (!canEdit || !selectedSubject) return;
    const init: Record<string, string> = {};
    let detectedMax = bulkMaxMarks;
    const subjLow = selectedSubject.trim().toLowerCase();
    classStudents.forEach((stu) => {
      const matched = results.find(
        (r) =>
          r.examName.trim().toLowerCase() === examName.trim().toLowerCase() &&
          r.term.trim().toLowerCase() === term.trim().toLowerCase() &&
          ((stu.erpId && r.studentErpId?.toUpperCase() === stu.erpId.toUpperCase()) ||
            r.studentId === stu.id)
      );
      const subMark = matched?.marks.find((m) => m.subject.trim().toLowerCase() === subjLow);
      if (subMark) {
        init[stu.id] = String(subMark.obtained);
        detectedMax = subMark.maxMarks || detectedMax;
      } else {
        init[stu.id] = '';
      }
    });
    setBulkMarks(init);
    setBulkMaxMarks(detectedMax || 100);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classStudents, results, examName, term, selectedSubject, canEdit]);

  const handleBulkSave = async () => {
    if (!selectedSubject) {
      pushToast('Select a subject first.', 'error');
      return;
    }
    if (!canEditSubject(role, userProfile, selectedSubject)) {
      pushToast(`You are only allowed to upload marks for your assigned subject(s).`, 'error');
      return;
    }
    if (!canEditClass(role, userProfile, cls)) {
      pushToast(`You are not assigned to ${cls}.`, 'error');
      return;
    }

    const toSave = classStudents.filter((s) => bulkMarks[s.id] !== undefined && bulkMarks[s.id].trim() !== '');
    if (toSave.length === 0) {
      pushToast('Enter marks for at least one student before saving.', 'info');
      return;
    }

    setSaving(true);
    let savedCount = 0;
    try {
      const workingResults = [...results];
      for (const stu of toSave) {
        const val = Math.min(bulkMaxMarks, Math.max(0, Number(bulkMarks[stu.id]) || 0));
        const subjectMark: SubjectMark = {
          subject: selectedSubject,
          obtained: val,
          maxMarks: Math.max(1, Number(bulkMaxMarks) || 100),
          updatedBy: userProfile?.displayName || 'Staff',
          updatedByUid: userProfile?.uid || '',
          updatedAt: Date.now(),
        };
        const updated = await upsertSubjectMarksForStudent({
          student: stu,
          examName,
          term,
          subjectMark,
          existingResults: workingResults,
          publishedBy: userProfile?.displayName || 'Staff',
          // Teacher uploads stay cleanly merged; Admin/Owner defaults to published
          defaultPublished: isAdminOrOwner ? true : false,
        });
        const idx = workingResults.findIndex((x) => x.id === updated.id);
        if (idx >= 0) workingResults[idx] = updated;
        else workingResults.push(updated);
        savedCount++;
      }
      setResults(workingResults);
      pushToast(
        `Saved ${selectedSubject} marks for ${savedCount} student(s) in ${cls}-${section}!`,
        'success'
      );
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePickStudent = (id: string) => {
    setSelectedStudentId(id);
    const s = roster.find((x) => x.id === id);
    if (!s) return;
    setStudentName(s.name);
    setRollNo(s.rollNo);
    setCls(s.className);
    setSection(s.section);
    setStudentErpId(s.erpId || '');
  };

  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isTeacherOrFaculty) {
      if (!selectedSubject || !canEditSubject(role, userProfile, selectedSubject)) {
        pushToast('You can only upload marks for your assigned subject(s).', 'error');
        return;
      }
      const matched = roster.find((x) => x.id === selectedStudentId);
      const fakeStudent: StudentRecord = matched || {
        id: studentErpId.trim() ? `stu_${studentErpId.trim().toLowerCase()}` : rollNo.trim(),
        erpId: studentErpId.trim().toUpperCase(),
        uid: '',
        name: studentName.trim(),
        className: cls,
        section,
        rollNo: rollNo.trim(),
        guardianName: '',
        phone: '',
        admissionYear: String(new Date().getFullYear()),
        status: 'Active',
      };
      const obt = Math.min(singleMax, Math.max(0, Number(singleObtained) || 0));
      setSaving(true);
      try {
        await upsertSubjectMarksForStudent({
          student: fakeStudent,
          examName,
          term,
          subjectMark: {
            subject: selectedSubject,
            obtained: obt,
            maxMarks: Math.max(1, Number(singleMax) || 100),
            updatedBy: userProfile?.displayName || 'Faculty',
            updatedByUid: userProfile?.uid || '',
            updatedAt: Date.now(),
          },
          existingResults: results,
          publishedBy: userProfile?.displayName || 'Faculty',
          defaultPublished: false,
        });
        setSingleObtained('');
        pushToast(`${selectedSubject} mark saved for ${fakeStudent.name}.`, 'success');
        await load();
      } catch (err) {
        pushToast(humanizeFirestoreError(err), 'error');
      } finally {
        setSaving(false);
      }
      return;
    }

    // Owner / Admin FULL report card override/publish
    const matched = roster.find((x) => x.id === selectedStudentId);
    const key = matched?.erpId || studentErpId.trim() || matched?.id || rollNo.trim();
    const docId = makeResultDocId(key, examName, term);
    setSaving(true);
    try {
      await saveResult({
        id: docId,
        studentId: matched?.id || rollNo.trim(),
        studentErpId: (matched?.erpId || studentErpId).trim().toUpperCase(),
        studentUid: matched?.uid || '',
        studentName: studentName.trim(),
        rollNo: rollNo.trim(),
        className: cls,
        section,
        examName: examName.trim(),
        term: term.trim(),
        marks: adminMarksRows
          .filter((m) => m.subject.trim())
          .map((m) => ({
            subject: m.subject.trim(),
            obtained: Math.min(m.maxMarks || 100, Math.max(0, Number(m.obtained) || 0)),
            maxMarks: Math.max(1, Number(m.maxMarks) || 100),
            updatedBy: userProfile?.displayName || 'Admin',
            updatedByUid: userProfile?.uid || '',
            updatedAt: Date.now(),
          })),
        remarks: remarks.trim(),
        published: true,
        publishedBy: userProfile?.displayName || 'Admin',
        updatedAt: Date.now(),
      });
      setSelectedStudentId('');
      setStudentErpId('');
      setStudentName('');
      setRollNo('');
      setRemarks('');
      pushToast('Complete report card saved & published!', 'success');
      await load();
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (r: ExamResult) => {
    if (!isAdminOrOwner) return;
    const next = { ...r, published: r.published === false ? true : false, updatedAt: Date.now() };
    try {
      await saveResult(next);
      setResults((prev) => prev.map((x) => (x.id === r.id ? next : x)));
      pushToast(
        next.published ? `Published ${r.studentName}'s report card.` : `Hidden ${r.studentName}'s report card (Draft).`,
        'success'
      );
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  const handleDelete = async (r: ExamResult) => {
    if (!isAdminOrOwner) return;
    if (!window.confirm(`Delete entire report card for ${r.studentName}?`)) return;
    try {
      await deleteResult(r.id);
      setResults((prev) => prev.filter((x) => x.id !== r.id));
      pushToast('Report card deleted.', 'info');
    } catch (err) {
      pushToast(humanizeFirestoreError(err), 'error');
    }
  };

  const handleExportCsv = () => {
    const allSubjects = Array.from(
      new Set(filteredResults.flatMap((r) => r.marks.map((m) => m.subject)))
    );
    const headers = ['ERP ID', 'Roll No', 'Student', 'Class', 'Section', 'Exam', 'Term', ...allSubjects, 'Total', 'Max', 'Percent', 'Grade', 'Status'];
    const rows = filteredResults.map((r) => {
      const obt = r.marks.reduce((a, b) => a + (Number(b.obtained) || 0), 0);
      const mx = r.marks.reduce((a, b) => a + (Number(b.maxMarks) || 0), 0) || 1;
      const pct = (obt / mx) * 100;
      return [
        r.studentErpId || '',
        r.rollNo,
        r.studentName,
        r.className,
        r.section,
        r.examName,
        r.term,
        ...allSubjects.map((s) => r.marks.find((m) => m.subject === s)?.obtained ?? ''),
        obt,
        mx,
        pct.toFixed(1),
        gradeFromPercent(pct),
        r.published === false ? 'Draft' : 'Published',
      ];
    });
    downloadCsv(`djps-results-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    pushToast('Exported results CSV (Excel-ready).', 'success');
  };

  const filteredResults = useMemo(() => {
    return results.filter((r) => {
      const mc = viewFilterCls === 'All' || r.className === viewFilterCls;
      const me = viewFilterExam === 'All' || r.examName === viewFilterExam;
      return mc && me;
    });
  }, [results, viewFilterCls, viewFilterExam]);

  // Analytics summary
  const analytics = useMemo(() => {
    if (filteredResults.length === 0) return { avg: 0, passPct: 0, topper: null as ExamResult | null };
    let totalPct = 0;
    let passed = 0;
    let topper: ExamResult | null = null;
    let topPct = -1;
    filteredResults.forEach((r) => {
      const obt = r.marks.reduce((a, b) => a + (Number(b.obtained) || 0), 0);
      const mx = r.marks.reduce((a, b) => a + (Number(b.maxMarks) || 0), 0) || 1;
      const pct = (obt / mx) * 100;
      totalPct += pct;
      if (pct >= 33) passed++;
      if (pct > topPct) {
        topPct = pct;
        topper = r;
      }
    });
    return {
      avg: totalPct / filteredResults.length,
      passPct: Math.round((passed / filteredResults.length) * 100),
      topper,
    };
  }, [filteredResults]);

  const facultyHasNoSubjects = isTeacherOrFaculty && availableSubjects.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold)]">
            {isAdminOrOwner
              ? 'Full Owner / Admin Marks Control'
              : isTeacherOrFaculty
                ? 'Subject-Locked Faculty Marks Portal'
                : 'Student Academic Performance'}
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold text-[var(--text-primary)]">
            Exam Results &amp; Report Cards
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {isTeacherOrFaculty
              ? 'Upload and update marks strictly for your assigned subject(s) without overwriting other teachers.'
              : 'Automatic CBSE 9-point grading (A1–E), smart subject merging, draft approval, CSV export, and printable report cards.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && filteredResults.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-accent)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--accent-gold)]"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[var(--accent-gold)] ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Role Subject Permission Banner for Teacher / Faculty */}
      {isTeacherOrFaculty && (
        <div
          className={`flex flex-wrap items-start gap-3 rounded-xl border p-4 text-xs ${
            facultyHasNoSubjects
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-800'
              : 'border-[var(--border-accent)] bg-[var(--accent-gold-soft)] text-[var(--navy-deep)]'
          }`}
        >
          {facultyHasNoSubjects ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          ) : (
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
          )}
          <div className="space-y-1">
            {facultyHasNoSubjects ? (
              <>
                <p className="font-semibold">No subjects assigned to your ERP account yet.</p>
                <p>
                  Ask the School Owner / Admin to open <strong>ERP IDs &amp; Accounts</strong> and assign your teaching subject(s) (e.g. Mathematics, Physics). Once assigned, you can upload marks for those subjects only.
                </p>
              </>
            ) : (
              <>
                <p className="font-semibold">
                  Your Authorized Subjects:{' '}
                  <span className="font-mono-nums text-[var(--accent-gold)]">
                    {assignedSubjects.join(', ')}
                  </span>
                </p>
                <p>
                  {assignedClasses.length > 0
                    ? `Authorized Classes: ${assignedClasses.join(', ')}. `
                    : 'Authorized for all classes in your subject(s). '}
                  Other subjects remain locked and can only be edited by their respective teacher or the School Admin/Owner.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* Analytics KPI Strip */}
      {filteredResults.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs font-medium text-[var(--text-muted)]">Class Average</p>
            <p className="font-mono-nums mt-1 text-2xl font-bold text-[var(--text-primary)]">
              {analytics.avg.toFixed(1)}%
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs font-medium text-[var(--text-muted)]">Pass Rate (≥33%)</p>
            <p className="font-mono-nums mt-1 text-2xl font-bold text-emerald-700">
              {analytics.passPct}%
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--navy-deep)] text-[#e2b949]">
              <Trophy className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--text-muted)]">Top Scorer</p>
              <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                {analytics.topper?.studentName || '—'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MARKS ENTRY WORKSPACE */}
      {canEdit && !facultyHasNoSubjects && (
        <div className="overflow-hidden rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] shadow-sm">
          {/* Entry Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-5 py-3">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setEntryMode('bulk')}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition ${
                  entryMode === 'bulk' ? 'bg-[var(--navy-deep)] text-white' : 'text-[var(--text-secondary)] hover:bg-white'
                }`}
              >
                <TableProperties className="h-3.5 w-3.5" /> Fast Bulk Class Grid
              </button>
              <button
                type="button"
                onClick={() => setEntryMode('single')}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition ${
                  entryMode === 'single' ? 'bg-[var(--navy-deep)] text-white' : 'text-[var(--text-secondary)] hover:bg-white'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />{' '}
                {isAdminOrOwner ? 'Full Report Card Editor' : 'Single Student Entry'}
              </button>
            </div>
            {isAdminOrOwner && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                <Unlock className="h-3.5 w-3.5" /> All Subjects Unlocked
              </span>
            )}
          </div>

          <div className="p-5 sm:p-6">
            {/* Shared Controls */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Class</label>
                <select
                  value={cls}
                  onChange={(e) => setCls(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
                >
                  {availableClasses.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Section</label>
                <select
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
                >
                  {SECTIONS.map((s) => <option key={s} value={s}>Section {s}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Exam</label>
                <input
                  list="djps-exams"
                  value={examName}
                  onChange={(e) => setExamName(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
                />
                <datalist id="djps-exams">
                  {EXAM_PRESETS.map((ex) => <option key={ex} value={ex} />)}
                </datalist>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Term</label>
                <input
                  list="djps-terms"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
                />
                <datalist id="djps-terms">
                  {TERM_PRESETS.map((t) => <option key={t} value={t} />)}
                </datalist>
              </div>
              {(entryMode === 'bulk' || isTeacherOrFaculty) && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Subject {isTeacherOrFaculty && <Lock className="ml-1 inline h-3 w-3 text-[var(--accent-gold)]" />}
                  </label>
                  <select
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    className="min-h-[42px] w-full rounded-lg border border-[var(--border-accent)] bg-[var(--bg-canvas)] px-3 text-sm font-semibold text-[var(--navy-deep)]"
                  >
                    {availableSubjects.map((sub) => <option key={sub} value={sub}>{sub}</option>)}
                  </select>
                </div>
              )}
            </div>

            {entryMode === 'bulk' ? (
              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[var(--bg-elevated)] px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-[var(--accent-gold)]" />
                    <span>
                      Entering <strong>{selectedSubject}</strong> marks for <strong>{cls}-{section}</strong> ({classStudents.length} students)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[var(--text-secondary)]">Max Marks:</label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={bulkMaxMarks}
                      onChange={(e) => setBulkMaxMarks(Math.max(1, Number(e.target.value) || 100))}
                      className="font-mono-nums h-9 w-20 rounded-md border border-[var(--border-hairline)] bg-white px-2 text-center font-semibold"
                    />
                  </div>
                </div>

                {classStudents.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[var(--text-muted)]">
                    No students enrolled in {cls}-{section} yet. Add students in the Students Roster first.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)]">
                    <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-semibold">
                          <th className="px-4 py-2.5">ERP ID / Roll</th>
                          <th className="px-4 py-2.5">Student Name</th>
                          <th className="px-4 py-2.5 w-36">{selectedSubject} Marks</th>
                          <th className="px-4 py-2.5 w-24 text-center">Grade</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {classStudents.map((stu) => {
                          const raw = bulkMarks[stu.id] ?? '';
                          const num = raw === '' ? null : Number(raw);
                          const pct = num !== null ? (num / (bulkMaxMarks || 1)) * 100 : null;
                          return (
                            <tr key={stu.id} className="hover:bg-[var(--bg-elevated)]/40">
                              <td className="font-mono-nums px-4 py-2.5 text-xs">
                                <span className="font-semibold text-[var(--accent-gold)]">{stu.erpId || '—'}</span>
                                <span className="ml-2 text-[var(--text-muted)]">#{stu.rollNo}</span>
                              </td>
                              <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">{stu.name}</td>
                              <td className="px-4 py-2">
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="number"
                                    min={0}
                                    max={bulkMaxMarks}
                                    value={raw}
                                    onChange={(e) => setBulkMarks((prev) => ({ ...prev, [stu.id]: e.target.value }))}
                                    placeholder="—"
                                    className="font-mono-nums min-h-[38px] w-20 rounded-md border border-[var(--border-hairline)] bg-white px-2.5 text-sm font-semibold focus:border-[var(--accent-gold)] focus:outline-none"
                                  />
                                  <span className="font-mono-nums text-xs text-[var(--text-muted)]">/ {bulkMaxMarks}</span>
                                </div>
                              </td>
                              <td className="font-mono-nums px-4 py-2.5 text-center text-xs font-bold text-[var(--navy-deep)]">
                                {pct !== null && !Number.isNaN(pct) ? gradeFromPercent(pct) : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {classStudents.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-[var(--text-muted)]">
                      {isAdminOrOwner
                        ? 'Saved report cards are automatically published for students.'
                        : 'Saved marks merge safely into each student report card as Draft until Admin/Owner publishes.'}
                    </p>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleBulkSave()}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--navy-deep)] px-6 text-sm font-semibold text-white transition hover:bg-[var(--navy-brand)] disabled:opacity-60"
                    >
                      {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 text-[#e2b949]" />}
                      Save All {selectedSubject} Marks
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleSingleSubmit} className="mt-5 space-y-4">
                {roster.length > 0 && (
                  <select
                    value={selectedStudentId}
                    onChange={(e) => handlePickStudent(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
                  >
                    <option value="">-- Quick pick student from roster --</option>
                    {roster
                      .filter((s) => isAdminOrOwner || canEditClass(role, userProfile, s.className))
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.className}-{s.section}, Roll #{s.rollNo}{s.erpId ? `, ERP: ${s.erpId}` : ''})
                        </option>
                      ))}
                  </select>
                )}
                <div className="grid gap-3 sm:grid-cols-3">
                  <input required value={studentName} onChange={(e) => setStudentName(e.target.value)} placeholder="Student Name" className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
                  <input value={studentErpId} onChange={(e) => setStudentErpId(e.target.value.toUpperCase())} placeholder="Student ERP ID (e.g. 260101)" className="font-mono-nums min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
                  <input required value={rollNo} onChange={(e) => setRollNo(e.target.value)} placeholder="Roll No." className="font-mono-nums min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
                </div>

                {isTeacherOrFaculty ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Obtained Marks ({selectedSubject})</label>
                      <input type="number" required min={0} max={singleMax} value={singleObtained} onChange={(e) => setSingleObtained(e.target.value)} className="font-mono-nums min-h-[42px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm font-semibold" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Max Marks</label>
                      <input type="number" required min={1} value={singleMax} onChange={(e) => setSingleMax(Number(e.target.value) || 100)} className="font-mono-nums min-h-[42px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {adminMarksRows.map((m, i) => (
                      <div key={i} className="grid gap-2 sm:grid-cols-[1fr_110px_110px_auto]">
                        <input list="djps-subjects" value={m.subject} onChange={(e) => { const n = [...adminMarksRows]; n[i] = { ...m, subject: e.target.value }; setAdminMarksRows(n); }} placeholder="Subject" className="min-h-[40px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
                        <input type="number" min={0} max={m.maxMarks} value={m.obtained} onChange={(e) => { const n = [...adminMarksRows]; n[i] = { ...m, obtained: Number(e.target.value) }; setAdminMarksRows(n); }} placeholder="Obtained" className="font-mono-nums min-h-[40px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
                        <input type="number" min={1} value={m.maxMarks} onChange={(e) => { const n = [...adminMarksRows]; n[i] = { ...m, maxMarks: Number(e.target.value) }; setAdminMarksRows(n); }} placeholder="Max" className="font-mono-nums min-h-[40px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm" />
                        <button type="button" onClick={() => setAdminMarksRows(adminMarksRows.filter((_, idx) => idx !== i))} className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-rose-500/35 text-rose-500">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    <datalist id="djps-subjects">
                      {SUBJECT_LIST.map((s) => <option key={s} value={s} />)}
                    </datalist>
                    <button type="button" onClick={() => setAdminMarksRows([...adminMarksRows, { subject: '', obtained: 0, maxMarks: 100 }])} className="text-xs font-semibold text-[var(--accent-gold)] hover:underline">
                      + Add Subject Row
                    </button>
                    <input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Principal / Teacher remarks (optional)" className="mt-2 min-h-[42px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm" />
                  </div>
                )}

                <button type="submit" disabled={saving} className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--navy-deep)] px-6 text-sm font-semibold text-white">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 text-[#e2b949]" />}
                  {isAdminOrOwner ? 'Save & Publish Full Report Card' : `Save ${selectedSubject} Mark`}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Result Filter Bar */}
      {results.length > 0 && (
        <div className="flex flex-wrap gap-3">
          <select value={viewFilterCls} onChange={(e) => setViewFilterCls(e.target.value)} className="min-h-[40px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium">
            <option value="All">All Classes</option>
            {CLASS_LIST.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={viewFilterExam} onChange={(e) => setViewFilterExam(e.target.value)} className="min-h-[40px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium">
            <option value="All">All Exams</option>
            {Array.from(new Set(results.map((r) => r.examName))).map((ex) => <option key={ex} value={ex}>{ex}</option>)}
          </select>
        </div>
      )}

      {/* Report Cards List */}
      <div className="space-y-4">
        {filteredResults.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-muted)]">
            {loading ? 'Loading exam results...' : 'No exam results available yet.'}
          </div>
        ) : (
          filteredResults.map((r) => {
            const totalObt = r.marks.reduce((acc, m) => acc + (Number(m.obtained) || 0), 0);
            const totalMax = r.marks.reduce((acc, m) => acc + (Number(m.maxMarks) || 0), 0) || 1;
            const pct = (totalObt / totalMax) * 100;
            const isDraft = r.published === false;
            return (
              <div key={r.id} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 transition hover:border-[var(--border-accent)]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
                  <div>
                    <h3 className="font-display flex flex-wrap items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                      {r.studentName}
                      <span className="font-mono-nums text-xs font-normal text-[var(--text-muted)]">
                        {r.studentErpId ? `ERP: ${r.studentErpId} · ` : ''}Roll #{r.rollNo}
                      </span>
                      {canEdit && (
                        <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold uppercase ${isDraft ? 'bg-amber-500/15 text-amber-800' : 'bg-emerald-500/15 text-emerald-800'}`}>
                          {isDraft ? <EyeOff className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                          {isDraft ? 'Draft' : 'Published'}
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-[var(--accent-gold)]">{r.className}-{r.section} · {r.examName} · {r.term}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-mono-nums mr-1 text-sm font-bold text-[var(--navy-deep)]">
                      {pct.toFixed(1)}% · Grade {gradeFromPercent(pct)}
                    </p>
                    {isAdminOrOwner && (
                      <button
                        type="button"
                        onClick={() => void togglePublish(r)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2.5 text-xs font-medium text-[var(--text-primary)]"
                      >
                        {isDraft ? <Eye className="h-3.5 w-3.5 text-emerald-700" /> : <EyeOff className="h-3.5 w-3.5 text-amber-700" />}
                        {isDraft ? 'Publish' : 'Hide'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPrintCard(r)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[var(--border-accent)] px-3 text-xs font-medium text-[var(--accent-gold)]"
                    >
                      <Printer className="h-3.5 w-3.5" /> Print
                    </button>
                    {isAdminOrOwner && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(r)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-rose-500/35 text-rose-500"
                        title="Only Admin/Owner can delete full report cards"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {r.marks.map((m, i) => {
                    const editableByMe = isTeacherOrFaculty && canEditSubject(role, userProfile, m.subject);
                    return (
                      <div
                        key={i}
                        className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs ${
                          editableByMe
                            ? 'border border-[var(--border-accent)] bg-[var(--accent-gold-soft)]'
                            : 'bg-[var(--bg-elevated)]'
                        }`}
                      >
                        <span className="flex items-center gap-1 truncate text-[var(--text-secondary)]">
                          {isTeacherOrFaculty && !editableByMe && (
                            <Lock className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                          )}
                          {m.subject}
                        </span>
                        <span className="font-mono-nums ml-2 font-semibold text-[var(--text-primary)]">
                          {m.obtained}/{m.maxMarks}
                        </span>
                      </div>
                    );
                  })}
                </div>
                {r.remarks && <p className="mt-3 text-xs italic text-[var(--text-muted)]">Remarks: {r.remarks}</p>}
              </div>
            );
          })
        )}
      </div>

      {/* Printable Report Card Modal */}
      {printCard && (
        <div
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setPrintCard(null)}
        >
          <div
            className="w-full max-w-lg rounded-xl border-2 border-[#0F274D] bg-white p-7 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border-b-2 border-[#0F274D] pb-3 text-center">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#B58927]">
                Official Academic Statement
              </p>
              <p className="font-display mt-0.5 text-2xl font-bold text-[#0F274D]">
                {siteConfig.schoolName}
              </p>
              <p className="text-xs text-slate-600">
                CBSE Affiliation No. {siteConfig.affiliationNo} · Est. {siteConfig.establishedYear}
              </p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-[#FAF8F3] p-3 text-xs">
              <p><strong>Student:</strong> {printCard.studentName}</p>
              <p><strong>ERP ID:</strong> <span className="font-mono-nums">{printCard.studentErpId || '—'}</span></p>
              <p><strong>Class:</strong> {printCard.className}-{printCard.section}</p>
              <p><strong>Roll No:</strong> <span className="font-mono-nums">{printCard.rollNo}</span></p>
              <p className="col-span-2"><strong>Examination:</strong> {printCard.examName} ({printCard.term})</p>
            </div>
            <table className="mt-4 w-full border-collapse text-xs">
              <thead>
                <tr className="border-y border-slate-300 bg-slate-100 text-left">
                  <th className="px-2 py-2">Subject</th>
                  <th className="px-2 py-2 text-right">Obtained</th>
                  <th className="px-2 py-2 text-right">Max</th>
                  <th className="px-2 py-2 text-right">Grade</th>
                </tr>
              </thead>
              <tbody>
                {printCard.marks.map((m, idx) => {
                  const mp = ((Number(m.obtained) || 0) / (Number(m.maxMarks) || 1)) * 100;
                  return (
                    <tr key={idx} className="border-b border-slate-200">
                      <td className="px-2 py-2 font-medium">{m.subject}</td>
                      <td className="font-mono-nums px-2 py-2 text-right">{m.obtained}</td>
                      <td className="font-mono-nums px-2 py-2 text-right">{m.maxMarks}</td>
                      <td className="font-mono-nums px-2 py-2 text-right font-semibold">{gradeFromPercent(mp)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {(() => {
              const obt = printCard.marks.reduce((a, b) => a + (Number(b.obtained) || 0), 0);
              const mx = printCard.marks.reduce((a, b) => a + (Number(b.maxMarks) || 0), 0) || 1;
              const pct = (obt / mx) * 100;
              return (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0F274D] px-4 py-2.5 text-white">
                  <span className="font-mono-nums text-xs font-semibold">
                    Result: {pct >= 33 ? 'PASS' : 'NEEDS IMPROVEMENT'}
                  </span>
                  <span className="font-mono-nums text-sm font-bold text-[#f0d07c]">
                    {obt}/{mx} ({pct.toFixed(1)}%) · Grade {gradeFromPercent(pct)}
                  </span>
                </div>
              );
            })()}
            {printCard.remarks && <p className="mt-3 text-xs italic text-slate-600">Remarks: {printCard.remarks}</p>}
            <div className="no-print mt-5 flex gap-2 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#0F274D] text-xs font-semibold text-white"
              >
                <Printer className="h-4 w-4" /> Print Report Card
              </button>
              <button
                type="button"
                onClick={() => setPrintCard(null)}
                className="min-h-[40px] rounded-lg border border-slate-300 px-4 text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
