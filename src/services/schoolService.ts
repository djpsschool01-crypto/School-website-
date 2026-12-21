import { createUserWithEmailAndPassword, signOut as fbSignOut } from 'firebase/auth';
import {
  addDoc,
  base64ToBytes,
  CHUNK_SIZE,
  chunkDocId,
  collection,
  db,
  deleteDoc,
  doc,
  erpIdToEmail,
  erpProvisionAuth,
  getDoc,
  getDocs,
  handleFirestoreError,
  limit,
  noticesDb,
  OperationType,
  orderBy,
  query,
  readFileAsBase64,
  serverTimestamp,
  setDoc,
  withTimeout,
} from '../lib/firebase';
import {
  DEFAULT_ACADEMIC_CATALOG,
  DEFAULT_FACULTY,
  DEFAULT_GALLERY_ITEMS,
  DEFAULT_SITE_CONFIG,
} from '../data/defaultSiteData';
import { makeResultDocId } from '../lib/erp';
import type {
  AcademicCatalog,
  AdmissionInquiry,
  AttendanceRecord,
  ContactMessage,
  DisclosureRecord,
  ExamResult,
  FacultyRecord,
  FeeRecord,
  GalleryItem,
  LeaveRequest,
  LibraryBook,
  LibraryIssue,
  NoticeRecord,
  SchoolEvent,
  SiteConfig,
  StudentRecord,
  StudyMaterial,
  SubjectMark,
  TimetableEntry,
  TransportRoute,
  UserProfile,
  UserRole,
} from '../types/school';

function toMillis(ts: unknown): number {
  if (!ts) return Date.now();
  if (typeof ts === 'number') return ts;
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().getTime();
  }
  return Date.now();
}

/* ==================== SITE CONFIG & ACADEMICS ==================== */

export async function fetchSiteConfig(): Promise<SiteConfig> {
  try {
    const snap = await withTimeout(getDoc(doc(db, 'SiteConfig', 'main')), 10000);
    if (!snap.exists()) return DEFAULT_SITE_CONFIG;
    const data = snap.data() as Partial<SiteConfig>;
    return {
      ...DEFAULT_SITE_CONFIG,
      ...data,
      theme: {
        ...DEFAULT_SITE_CONFIG.theme,
        ...(data.theme || {}),
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'SiteConfig/main');
    return DEFAULT_SITE_CONFIG;
  }
}

export async function saveSiteConfig(config: SiteConfig): Promise<void> {
  try {
    await withTimeout(
      setDoc(doc(db, 'SiteConfig', 'main'), {
        ...config,
        updatedAt: new Date().toISOString(),
      }),
      20000
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'SiteConfig/main', true);
  }
}

export async function fetchAcademicCatalog(): Promise<AcademicCatalog> {
  try {
    const snap = await withTimeout(getDoc(doc(db, 'SiteConfig', 'academics')), 10000);
    if (!snap.exists()) return DEFAULT_ACADEMIC_CATALOG;
    const data = snap.data() as Partial<AcademicCatalog>;
    return {
      pypData: {
        X: data.pypData?.X || DEFAULT_ACADEMIC_CATALOG.pypData.X,
        XII: data.pypData?.XII || DEFAULT_ACADEMIC_CATALOG.pypData.XII,
      },
      syllabusData: {
        SEC: data.syllabusData?.SEC || DEFAULT_ACADEMIC_CATALOG.syllabusData.SEC,
        SRSEC: data.syllabusData?.SRSEC || DEFAULT_ACADEMIC_CATALOG.syllabusData.SRSEC,
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'SiteConfig/academics');
    return DEFAULT_ACADEMIC_CATALOG;
  }
}

export async function saveAcademicCatalog(catalog: AcademicCatalog): Promise<void> {
  try {
    await withTimeout(setDoc(doc(db, 'SiteConfig', 'academics'), catalog), 20000);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'SiteConfig/academics', true);
  }
}

/* ==================== NOTICES (djps-website-3a826) ==================== */

export async function fetchNotices(maxItems = 50): Promise<NoticeRecord[]> {
  const path = 'Notices';
  try {
    const q = query(collection(noticesDb, path), orderBy('timestamp', 'desc'), limit(maxItems));
    const snap = await withTimeout(getDocs(q), 15000);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        description: String(data.description || ''),
        link: data.link ? String(data.link) : null,
        category: data.category ? String(data.category) : 'Official Notice',
        timestampMs: toMillis(data.timestamp),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path, true);
    return [];
  }
}

export async function createNotice(payload: {
  title: string;
  description: string;
  link?: string | null;
  category?: string;
}): Promise<void> {
  try {
    await withTimeout(
      addDoc(collection(noticesDb, 'Notices'), {
        title: payload.title.trim(),
        description: payload.description.trim(),
        link: payload.link?.trim() || null,
        category: payload.category?.trim() || 'Official Notice',
        timestamp: serverTimestamp(),
      }),
      15000
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'Notices', true);
  }
}

export async function removeNotice(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(noticesDb, 'Notices', id)), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `Notices/${id}`, true);
  }
}

/* ==================== MANDATORY DISCLOSURE (chunked in djpschool) ==================== */

export async function fetchDisclosures(maxItems = 50): Promise<DisclosureRecord[]> {
  const path = 'MandatoryDisclosure';
  try {
    const q = query(collection(db, path), orderBy('timestamp', 'asc'), limit(maxItems));
    const snap = await withTimeout(getDocs(q), 18000);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        fileName: String(data.fileName || ''),
        mimeType: String(data.mimeType || 'application/pdf'),
        size: Number(data.size) || 0,
        chunks: Number(data.chunks) || 0,
        timestampMs: toMillis(data.timestamp),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path, true);
    return [];
  }
}

export async function uploadDisclosureDocument(
  title: string,
  file: File,
  onProgress?: (pct: number) => void
): Promise<string> {
  const b64 = await readFileAsBase64(file);
  if (!b64) throw new Error('Selected file is empty.');
  const totalChunks = Math.ceil(b64.length / CHUNK_SIZE);
  const mainRef = doc(collection(db, 'MandatoryDisclosure'));

  try {
    // Write chunks first so incomplete documents never show up in public listings
    for (let i = 0; i < totalChunks; i++) {
      await withTimeout(
        setDoc(doc(db, 'MandatoryDisclosure', mainRef.id, 'chunks', chunkDocId(i)), {
          i,
          data: b64.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE),
        }),
        45000
      );
      onProgress?.(Math.round(((i + 1) / totalChunks) * 100));
    }

    await withTimeout(
      setDoc(mainRef, {
        title: title.trim(),
        fileName: file.name,
        mimeType: file.type || 'application/pdf',
        size: file.size,
        chunks: totalChunks,
        timestamp: serverTimestamp(),
      }),
      45000
    );
    return mainRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `MandatoryDisclosure/${mainRef.id}`, true);
    return '';
  }
}

export async function loadDisclosureBlob(
  id: string
): Promise<{ title: string; fileName: string; mimeType: string; blob: Blob }> {
  try {
    const mainSnap = await withTimeout(getDoc(doc(db, 'MandatoryDisclosure', id)), 18000);
    if (!mainSnap.exists()) {
      throw new Error('This document was not found or has been removed.');
    }
    const data = mainSnap.data();
    const total = Number(data.chunks) || 0;
    const parts = await Promise.all(
      Array.from({ length: total }, async (_, i) => {
        const snap = await withTimeout(
          getDoc(doc(db, 'MandatoryDisclosure', id, 'chunks', chunkDocId(i))),
          25000
        );
        if (!snap.exists()) throw new Error(`Missing document chunk ${i + 1}.`);
        return base64ToBytes(String(snap.data().data || ''));
      })
    );
    const mimeType = String(data.mimeType || 'application/pdf');
    return {
      title: String(data.title || 'Document'),
      fileName: String(data.fileName || 'document'),
      mimeType,
      blob: new Blob(parts as BlobPart[], { type: mimeType }),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `MandatoryDisclosure/${id}`, true);
    throw err;
  }
}

export async function deleteDisclosureDocument(id: string, chunkCount: number): Promise<void> {
  try {
    for (let i = 0; i < chunkCount; i++) {
      await withTimeout(deleteDoc(doc(db, 'MandatoryDisclosure', id, 'chunks', chunkDocId(i))), 15000);
    }
    await withTimeout(deleteDoc(doc(db, 'MandatoryDisclosure', id)), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `MandatoryDisclosure/${id}`, true);
  }
}

/* ==================== GALLERY ==================== */

export async function fetchGalleryItems(): Promise<GalleryItem[]> {
  try {
    const q = query(collection(db, 'GalleryItems'), orderBy('order', 'asc'), limit(150));
    const snap = await withTimeout(getDocs(q), 12000);
    if (snap.empty) return DEFAULT_GALLERY_ITEMS;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryItem, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'GalleryItems');
    return DEFAULT_GALLERY_ITEMS;
  }
}

export async function saveGalleryItem(item: GalleryItem): Promise<void> {
  try {
    await withTimeout(setDoc(doc(db, 'GalleryItems', item.id), item), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `GalleryItems/${item.id}`, true);
  }
}

export async function deleteGalleryItem(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'GalleryItems', id)), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `GalleryItems/${id}`, true);
  }
}

export async function seedDefaultGallery(): Promise<void> {
  for (const item of DEFAULT_GALLERY_ITEMS) {
    await saveGalleryItem(item);
  }
}

/* ==================== FACULTY ==================== */

export async function fetchFaculty(): Promise<FacultyRecord[]> {
  try {
    const q = query(collection(db, 'Faculty'), orderBy('order', 'asc'), limit(100));
    const snap = await withTimeout(getDocs(q), 12000);
    if (snap.empty) return DEFAULT_FACULTY;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FacultyRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'Faculty');
    return DEFAULT_FACULTY;
  }
}

export async function saveFaculty(record: FacultyRecord): Promise<void> {
  try {
    await withTimeout(setDoc(doc(db, 'Faculty', record.id), record), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `Faculty/${record.id}`, true);
  }
}

export async function deleteFaculty(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'Faculty', id)), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `Faculty/${id}`, true);
  }
}

/* ==================== USERS & ROLES ==================== */

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await withTimeout(getDoc(doc(db, 'Users', uid)), 10000);
    if (!snap.exists()) return null;
    return { uid: snap.id, ...(snap.data() as Omit<UserProfile, 'uid'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `Users/${uid}`);
    return null;
  }
}

export async function fetchAllUsers(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'Users'), limit(200));
    const snap = await withTimeout(getDocs(q), 15000);
    return snap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<UserProfile, 'uid'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'Users', true);
    return [];
  }
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  try {
    const cleanProfile = Object.fromEntries(
      Object.entries({
        ...profile,
        updatedAt: new Date().toISOString(),
      }).filter(([, value]) => value !== undefined)
    );
    await withTimeout(
      setDoc(doc(db, 'Users', profile.uid), cleanProfile),
      15000
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `Users/${profile.uid}`, true);
  }
}

/* ==================== STUDENTS ==================== */

export async function fetchStudents(): Promise<StudentRecord[]> {
  try {
    const q = query(collection(db, 'Students'), limit(300));
    const snap = await withTimeout(getDocs(q), 15000);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudentRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'Students', true);
    return [];
  }
}

export async function saveStudent(student: StudentRecord): Promise<void> {
  try {
    await withTimeout(setDoc(doc(db, 'Students', student.id), student), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `Students/${student.id}`, true);
  }
}

export async function deleteStudent(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'Students', id)), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `Students/${id}`, true);
  }
}

/* ==================== ADMISSIONS ==================== */

export async function submitAdmissionInquiry(
  inquiry: Omit<AdmissionInquiry, 'id' | 'status' | 'createdAt'>
): Promise<void> {
  try {
    await withTimeout(
      addDoc(collection(db, 'Admissions'), {
        ...inquiry,
        status: 'New',
        createdAt: Date.now(),
      }),
      10000
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'Admissions');
  }
}

export async function fetchAdmissions(): Promise<AdmissionInquiry[]> {
  try {
    const q = query(collection(db, 'Admissions'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await withTimeout(getDocs(q), 15000);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdmissionInquiry, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'Admissions', true);
    return [];
  }
}

export async function saveAdmission(record: AdmissionInquiry): Promise<void> {
  try {
    await withTimeout(setDoc(doc(db, 'Admissions', record.id), record), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `Admissions/${record.id}`, true);
  }
}

export async function deleteAdmission(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'Admissions', id)), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `Admissions/${id}`, true);
  }
}

/* ==================== CONTACT MESSAGES ==================== */

export async function submitContactMessage(
  msg: Omit<ContactMessage, 'id' | 'status' | 'createdAt'>
): Promise<void> {
  try {
    await withTimeout(
      addDoc(collection(db, 'ContactMessages'), {
        ...msg,
        status: 'Unread',
        createdAt: Date.now(),
      }),
      10000
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'ContactMessages');
  }
}

export async function fetchContactMessages(): Promise<ContactMessage[]> {
  try {
    const q = query(collection(db, 'ContactMessages'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await withTimeout(getDocs(q), 15000);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'ContactMessages', true);
    return [];
  }
}

export async function saveContactMessage(msg: ContactMessage): Promise<void> {
  try {
    await withTimeout(setDoc(doc(db, 'ContactMessages', msg.id), msg), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `ContactMessages/${msg.id}`, true);
  }
}

/* ==================== ATTENDANCE ==================== */

export async function fetchAttendance(id: string): Promise<AttendanceRecord | null> {
  try {
    const snap = await withTimeout(getDoc(doc(db, 'Attendance', id)), 12000);
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<AttendanceRecord, 'id'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `Attendance/${id}`);
    return null;
  }
}

export async function fetchRecentAttendance(maxItems = 60): Promise<AttendanceRecord[]> {
  try {
    const q = query(collection(db, 'Attendance'), orderBy('updatedAt', 'desc'), limit(maxItems));
    const snap = await withTimeout(getDocs(q), 15000);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'Attendance', true);
    return [];
  }
}

export async function saveAttendance(record: AttendanceRecord): Promise<void> {
  try {
    await withTimeout(setDoc(doc(db, 'Attendance', record.id), record), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `Attendance/${record.id}`, true);
  }
}

/* ==================== STUDY MATERIALS ==================== */

export async function fetchStudyMaterials(): Promise<StudyMaterial[]> {
  try {
    const q = query(collection(db, 'StudyMaterials'), orderBy('createdAt', 'desc'), limit(150));
    const snap = await withTimeout(getDocs(q), 15000);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyMaterial, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'StudyMaterials', true);
    return [];
  }
}

export async function saveStudyMaterial(material: StudyMaterial): Promise<void> {
  try {
    await withTimeout(setDoc(doc(db, 'StudyMaterials', material.id), material), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `StudyMaterials/${material.id}`, true);
  }
}

export async function deleteStudyMaterial(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'StudyMaterials', id)), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `StudyMaterials/${id}`, true);
  }
}

/* ==================== EXAM RESULTS ==================== */

export async function fetchResults(): Promise<ExamResult[]> {
  try {
    const q = query(collection(db, 'Results'), orderBy('updatedAt', 'desc'), limit(200));
    const snap = await withTimeout(getDocs(q), 15000);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExamResult, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'Results', true);
    return [];
  }
}

export async function saveResult(result: ExamResult): Promise<void> {
  try {
    await withTimeout(setDoc(doc(db, 'Results', result.id), result), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `Results/${result.id}`, true);
  }
}

export async function deleteResult(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'Results', id)), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `Results/${id}`, true);
  }
}

/* ==================== TIMETABLE ==================== */

export async function fetchTimetable(): Promise<TimetableEntry[]> {
  try {
    const q = query(collection(db, 'Timetable'), limit(120));
    const snap = await withTimeout(getDocs(q), 15000);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TimetableEntry, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'Timetable', true);
    return [];
  }
}

export async function saveTimetableEntry(entry: TimetableEntry): Promise<void> {
  try {
    await withTimeout(setDoc(doc(db, 'Timetable', entry.id), entry), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `Timetable/${entry.id}`, true);
  }
}

/* ==================== ERP ACCOUNT PROVISIONING ==================== */

export async function deleteUserProfile(uid: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'Users', uid)), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `Users/${uid}`, true);
  }
}

/**
 * Provisions a real Firebase Auth login using a secondary app instance so the
 * currently logged-in Owner/Admin stays signed in. Never stores passwords in Firestore.
 */
export async function provisionErpAccount(payload: {
  erpId: string;
  password: string;
  displayName: string;
  role: UserRole;
  phone?: string;
  className?: string;
  batchCode?: string;
  admissionYear?: string;
  section?: string;
  rollNo?: string;
  designation?: string;
  department?: string;
  assignedSubjects?: string[];
  assignedClasses?: string[];
  emailOverride?: string;
  autoLinkStudent?: boolean;
}): Promise<UserProfile> {
  const normalizedErpId = payload.erpId.trim().toUpperCase();
  const authEmail = payload.emailOverride?.trim()
    ? payload.emailOverride.trim().toLowerCase()
    : erpIdToEmail(normalizedErpId);

  if (!authEmail) throw new Error('Enter a valid ERP ID or email address.');
  if (payload.password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  let uid = '';
  try {
    const cred = await createUserWithEmailAndPassword(erpProvisionAuth, authEmail, payload.password);
    uid = cred.user.uid;
  } finally {
    // Always sign out secondary app immediately so no stale session persists
    await fbSignOut(erpProvisionAuth).catch(() => {});
  }

  const profile: UserProfile = {
    uid,
    erpId: normalizedErpId,
    email: authEmail,
    displayName: payload.displayName.trim(),
    role: payload.role,
    phone: payload.phone?.trim() || '',
    className: payload.className?.trim() || '',
    batchCode: payload.batchCode?.trim() || '',
    section: payload.section?.trim() || '',
    rollNo: payload.rollNo?.trim() || '',
    employeeId: payload.role !== 'student' ? normalizedErpId : '',
    designation: payload.designation?.trim() || '',
    department: payload.department?.trim() || '',
    assignedSubjects: payload.role === 'teacher' || payload.role === 'faculty' ? (payload.assignedSubjects || []) : [],
    assignedClasses: payload.role === 'teacher' || payload.role === 'faculty' ? (payload.assignedClasses || []) : [],
    active: true,
    updatedAt: new Date().toISOString(),
  };

  await saveUserProfile(profile);

  if (payload.role === 'student' && payload.autoLinkStudent) {
    await saveStudent({
      id: `stu_${normalizedErpId.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
      erpId: normalizedErpId,
      uid,
      name: profile.displayName,
      className: profile.className || 'Class 1',
      batchCode: payload.batchCode?.trim() || '',
      section: profile.section || 'A',
      rollNo: profile.rollNo || normalizedErpId,
      guardianName: 'Parent / Guardian',
      phone: profile.phone || '',
      email: authEmail,
      admissionYear: payload.admissionYear || String(new Date().getFullYear()),
      status: 'Active',
    });
  }

  return profile;
}

/**
 * Safely merges a SINGLE subject mark into a student's ExamResult document
 * without overwriting marks uploaded by other subject teachers.
 */
export async function upsertSubjectMarksForStudent(payload: {
  student: StudentRecord;
  examName: string;
  term: string;
  subjectMark: SubjectMark;
  existingResults: ExamResult[];
  publishedBy: string;
  defaultPublished?: boolean;
}): Promise<ExamResult> {
  const studentKey = payload.student.erpId || payload.student.id;
  const matchedExisting = payload.existingResults.find(
    (r) =>
      r.examName.trim().toLowerCase() === payload.examName.trim().toLowerCase() &&
      r.term.trim().toLowerCase() === payload.term.trim().toLowerCase() &&
      ((payload.student.erpId && r.studentErpId?.toUpperCase() === payload.student.erpId.toUpperCase()) ||
        r.studentId === payload.student.id)
  );

  const docId = matchedExisting?.id || makeResultDocId(studentKey, payload.examName, payload.term);
  const currentMarks = matchedExisting ? [...matchedExisting.marks] : [];
  const subjLower = payload.subjectMark.subject.trim().toLowerCase();
  const idx = currentMarks.findIndex((m) => m.subject.trim().toLowerCase() === subjLower);
  if (idx >= 0) {
    currentMarks[idx] = payload.subjectMark;
  } else {
    currentMarks.push(payload.subjectMark);
  }

  const next: ExamResult = {
    id: docId,
    studentId: payload.student.id,
    studentErpId: payload.student.erpId || '',
    studentUid: payload.student.uid || '',
    studentName: payload.student.name,
    rollNo: payload.student.rollNo,
    className: payload.student.className,
    section: payload.student.section,
    examName: payload.examName.trim(),
    term: payload.term.trim(),
    marks: currentMarks,
    remarks: matchedExisting?.remarks || '',
    published: matchedExisting?.published ?? (payload.defaultPublished ?? true),
    publishedBy: payload.publishedBy,
    updatedAt: Date.now(),
  };

  await saveResult(next);
  return next;
}

/* ==================== FEES & PAYMENTS ERP ==================== */

export async function fetchFees(maxItems = 350): Promise<FeeRecord[]> {
  try {
    const q = query(collection(db, 'Fees'), orderBy('updatedAt', 'desc'), limit(maxItems));
    const snap = await withTimeout(getDocs(q), 15000);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FeeRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'Fees', true);
    return [];
  }
}

export async function saveFee(record: FeeRecord): Promise<void> {
  try {
    await withTimeout(setDoc(doc(db, 'Fees', record.id), record), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `Fees/${record.id}`, true);
  }
}

export async function deleteFee(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'Fees', id)), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `Fees/${id}`, true);
  }
}

/* ==================== LEAVE MANAGEMENT ERP ==================== */

export async function fetchLeaves(maxItems = 200): Promise<LeaveRequest[]> {
  try {
    const q = query(collection(db, 'LeaveRequests'), orderBy('createdAt', 'desc'), limit(maxItems));
    const snap = await withTimeout(getDocs(q), 15000);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LeaveRequest, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'LeaveRequests', true);
    return [];
  }
}

export async function saveLeave(record: LeaveRequest): Promise<void> {
  try {
    await withTimeout(setDoc(doc(db, 'LeaveRequests', record.id), record), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `LeaveRequests/${record.id}`, true);
  }
}

export async function deleteLeave(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'LeaveRequests', id)), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `LeaveRequests/${id}`, true);
  }
}

/* ==================== TRANSPORT ROUTES ERP ==================== */

export async function fetchTransportRoutes(): Promise<TransportRoute[]> {
  try {
    const q = query(collection(db, 'TransportRoutes'), limit(100));
    const snap = await withTimeout(getDocs(q), 15000);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TransportRoute, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'TransportRoutes', true);
    return [];
  }
}

export async function saveTransportRoute(route: TransportRoute): Promise<void> {
  try {
    await withTimeout(setDoc(doc(db, 'TransportRoutes', route.id), route), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `TransportRoutes/${route.id}`, true);
  }
}

export async function deleteTransportRoute(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'TransportRoutes', id)), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `TransportRoutes/${id}`, true);
  }
}

/* ==================== LIBRARY & OPAC ERP ==================== */

export async function fetchLibraryBooks(): Promise<LibraryBook[]> {
  try {
    const q = query(collection(db, 'LibraryBooks'), limit(300));
    const snap = await withTimeout(getDocs(q), 15000);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LibraryBook, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'LibraryBooks', true);
    return [];
  }
}

export async function saveLibraryBook(book: LibraryBook): Promise<void> {
  try {
    await withTimeout(setDoc(doc(db, 'LibraryBooks', book.id), book), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `LibraryBooks/${book.id}`, true);
  }
}

export async function deleteLibraryBook(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'LibraryBooks', id)), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `LibraryBooks/${id}`, true);
  }
}

export async function fetchLibraryIssues(): Promise<LibraryIssue[]> {
  try {
    const q = query(collection(db, 'LibraryIssues'), orderBy('issueDate', 'desc'), limit(250));
    const snap = await withTimeout(getDocs(q), 15000);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LibraryIssue, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'LibraryIssues', true);
    return [];
  }
}

export async function saveLibraryIssue(issue: LibraryIssue): Promise<void> {
  try {
    await withTimeout(setDoc(doc(db, 'LibraryIssues', issue.id), issue), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `LibraryIssues/${issue.id}`, true);
  }
}

export async function deleteLibraryIssue(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'LibraryIssues', id)), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `LibraryIssues/${id}`, true);
  }
}

/* ==================== ACADEMIC CALENDAR & EVENTS ERP ==================== */

export async function fetchSchoolEvents(): Promise<SchoolEvent[]> {
  try {
    const q = query(collection(db, 'SchoolEvents'), orderBy('date', 'asc'), limit(150));
    const snap = await withTimeout(getDocs(q), 15000);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SchoolEvent, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'SchoolEvents', true);
    return [];
  }
}

export async function saveSchoolEvent(ev: SchoolEvent): Promise<void> {
  try {
    await withTimeout(setDoc(doc(db, 'SchoolEvents', ev.id), ev), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `SchoolEvents/${ev.id}`, true);
  }
}

export async function deleteSchoolEvent(id: string): Promise<void> {
  try {
    await withTimeout(deleteDoc(doc(db, 'SchoolEvents', id)), 15000);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `SchoolEvents/${id}`, true);
  }
}
