import type { StudentRecord, UserProfile, UserRole } from '../types/school';

/**
 * Standard CBSE & DJPS subject catalog for teacher assignment, marks entry,
 * homework tagging, and timetable scheduling.
 */
export const SUBJECT_LIST = [
  'English',
  'Hindi',
  'Sanskrit',
  'Mathematics',
  'Science',
  'Social Science',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'Information Technology',
  'Accountancy',
  'Business Studies',
  'Economics',
  'History',
  'Geography',
  'Political Science',
  'Sociology',
  'Psychology',
  'Physical Education',
  'Fine Arts',
  'General Knowledge',
  'EVS',
  'Moral Science',
];

/**
 * Default 2-digit batch codes matching the YYBBRR ERP ID scheme:
 * - Class 1 → 01 (e.g. 2026 Class 1 Roll 1 = 260101)
 * - Class 2 → 02 (e.g. 2026 Class 2 Roll 1 = 260201)
 * - Class 3 → 03 (e.g. 2026 Class 3 Roll 1 = 260301)
 * - ... Class 12 → 12
 * - Pre-primary: Nursery → 91, LKG → 92, UKG → 93
 */
export const CLASS_BATCH_CODE: Record<string, string> = {
  'Class 1': '01',
  'Class 2': '02',
  'Class 3': '03',
  'Class 4': '04',
  'Class 5': '05',
  'Class 6': '06',
  'Class 7': '07',
  'Class 8': '08',
  'Class 9': '09',
  'Class 10': '10',
  'Class 11': '11',
  'Class 12': '12',
  Nursery: '91',
  LKG: '92',
  UKG: '93',
};

export function yearToTwoDigits(year?: string | number): string {
  const s = String(year || new Date().getFullYear()).replace(/\D/g, '');
  if (s.length >= 4) return s.slice(-2);
  if (s.length === 2) return s;
  return String(new Date().getFullYear()).slice(-2);
}

export function normalizeBatchCode(batchOrClass: string): string {
  const trimmed = batchOrClass.trim();
  if (CLASS_BATCH_CODE[trimmed]) return CLASS_BATCH_CODE[trimmed];
  const digits = trimmed.replace(/\D/g, '');
  if (digits) return digits.padStart(2, '0').slice(-2);
  return '01';
}

export function formatRollSegment(rollNumber: string | number): string {
  const n = Math.max(1, parseInt(String(rollNumber).replace(/\D/g, ''), 10) || 1);
  return n < 100 ? String(n).padStart(2, '0') : String(n);
}

/**
 * Generates student ERP ID strictly in `year + batch + rollNumber` format.
 * Examples:
 * - buildStudentErpId('2026', '01', 1) => "260101"
 * - buildStudentErpId('2026', '02', 1) => "260201"
 * - buildStudentErpId('2026', '03', 1) => "260301"
 */
export function buildStudentErpId(
  admissionYear: string | number,
  batchCode: string,
  rollNumber: string | number
): string {
  const yy = yearToTwoDigits(admissionYear);
  const bb = normalizeBatchCode(batchCode);
  const rr = formatRollSegment(rollNumber);
  return `${yy}${bb}${rr}`;
}

/**
 * Parses an existing YYBBRR ERP ID into parts if numeric (6–7 digits).
 */
export function parseStudentErpId(
  erpId: string
): { year2: string; batch2: string; rollNo: string } | null {
  const clean = erpId.trim().replace(/\D/g, '');
  if (clean.length < 6 || clean.length > 7) return null;
  return {
    year2: clean.slice(0, 2),
    batch2: clean.slice(2, 4),
    rollNo: clean.slice(4),
  };
}

/**
 * Computes the next unused numeric roll number for a given (year, batch) cohort
 * across both Students roster and Users profiles so collisions are avoided.
 */
export function getNextRollNumber(
  admissionYear: string | number,
  batchCode: string,
  existingStudents: Pick<StudentRecord, 'erpId' | 'rollNo' | 'admissionYear' | 'className' | 'batchCode'>[] = [],
  existingUsers: Pick<UserProfile, 'erpId' | 'rollNo'>[] = []
): number {
  const prefix = `${yearToTwoDigits(admissionYear)}${normalizeBatchCode(batchCode)}`;
  let maxRoll = 0;

  for (const s of existingStudents) {
    const id = (s.erpId || '').trim();
    if (id.startsWith(prefix) && /^\d+$/.test(id) && id.length >= 6) {
      const r = parseInt(id.slice(4), 10);
      if (!Number.isNaN(r) && r > maxRoll) maxRoll = r;
    } else if (
      s.admissionYear &&
      yearToTwoDigits(s.admissionYear) === yearToTwoDigits(admissionYear) &&
      normalizeBatchCode(s.batchCode || s.className) === normalizeBatchCode(batchCode)
    ) {
      const r = parseInt(String(s.rollNo || '').replace(/\D/g, ''), 10);
      if (!Number.isNaN(r) && r > maxRoll) maxRoll = r;
    }
  }

  for (const u of existingUsers) {
    const id = (u.erpId || '').trim();
    if (id.startsWith(prefix) && /^\d+$/.test(id) && id.length >= 6) {
      const r = parseInt(id.slice(4), 10);
      if (!Number.isNaN(r) && r > maxRoll) maxRoll = r;
    }
  }

  return maxRoll + 1;
}

/**
 * Generates next Staff / Teacher / Admin ERP ID (e.g. 26T001, 26F001, 26A001).
 */
export function buildNextStaffErpId(
  role: UserRole,
  year: string | number,
  existingUsers: Pick<UserProfile, 'erpId'>[] = []
): string {
  const yy = yearToTwoDigits(year);
  const tag = role === 'teacher' ? 'T' : role === 'faculty' ? 'F' : role === 'owner' ? 'O' : 'A';
  const prefix = `${yy}${tag}`;
  let maxSeq = 0;
  for (const u of existingUsers) {
    const id = (u.erpId || '').trim().toUpperCase();
    if (id.startsWith(prefix)) {
      const n = parseInt(id.slice(prefix.length).replace(/\D/g, ''), 10);
      if (!Number.isNaN(n) && n > maxSeq) maxSeq = n;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

export function slugKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'default';
}

/**
 * Deterministic Firestore document ID for a student's exam result so different
 * subject teachers cleanly merge their subject marks into the same report card.
 */
export function makeResultDocId(
  studentKey: string,
  examName: string,
  term: string
): string {
  return `res_${slugKey(studentKey)}__${slugKey(examName)}__${slugKey(term)}`;
}

/**
 * Checks whether a user can edit marks for a given subject.
 * - Owner / Admin: FULL access to all subjects.
 * - Teacher / Faculty: STRICTLY restricted to their assigned subjects.
 */
export function canEditSubject(
  role: UserRole,
  profile: UserProfile | null,
  subject: string
): boolean {
  if (role === 'owner' || role === 'admin') return true;
  if (role === 'student') return false;
  const assigned = (profile?.assignedSubjects || []).map((s) => s.trim().toLowerCase());
  if (assigned.length === 0) return false;
  return assigned.includes(subject.trim().toLowerCase());
}

/**
 * Checks whether a teacher/faculty can access a class for marks entry.
 * If assignedClasses is empty, allows all classes (still locked to assigned subjects).
 */
export function canEditClass(
  role: UserRole,
  profile: UserProfile | null,
  className: string
): boolean {
  if (role === 'owner' || role === 'admin') return true;
  if (role === 'student') return false;
  const assigned = (profile?.assignedClasses || []).map((c) => c.trim().toLowerCase());
  if (assigned.length === 0) return true;
  return assigned.includes(className.trim().toLowerCase());
}

/**
 * Returns the clean WhatsApp URL for an Indian phone number.
 */
export function whatsappLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '').replace(/^0+/, '');
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

/**
 * Triggers a CSV file download (Excel compatible with UTF-8 BOM).
 */
export function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number | undefined | null)[][]
): void {
  const esc = (v: string | number | undefined | null) => {
    const s = v == null ? '' : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
