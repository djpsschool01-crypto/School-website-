export type UserRole = 'owner' | 'admin' | 'teacher' | 'faculty' | 'student';

export type RoutePath =
  | '/'
  | '/about'
  | '/gallery'
  | '/updates'
  | '/admission'
  | '/mandatory-disclosure'
  | '/view-document'
  | '/papers'
  | '/curricular'
  | '/ebook'
  | '/digilocker'
  | '/pariksha'
  | '/cbse'
  | '/contact'
  | '/djps-bot'
  | '/admin-login'
  | '/dashboard';

export type GalleryCategory =
  | 'infra'
  | 'events'
  | 'sports'
  | 'teachers'
  | 'awards'
  | 'moments';

export interface ThemeTokens {
  navyDeep: string;
  accentGold: string;
  accentGoldHover: string;
}

export interface HeroSlide {
  id: string;
  imageUrl: string;
  alt: string;
}

export interface AwardSlide {
  id: string;
  imageUrl: string;
  caption: string;
}

export interface CampusCard {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
}

export interface ImportantLink {
  id: string;
  label: string;
  url: string;
  icon: 'graduation' | 'book' | 'laptop' | 'medical' | 'globe' | 'shield';
}

export interface AboutSection {
  id: string;
  title: string;
  paragraphs: string[];
  quote?: string;
  quoteAuthor?: string;
}

export interface SiteConfig {
  schoolName: string;
  shortName: string;
  tagline: string;
  subtitle: string;
  sessionLabel: string;
  mediumBanner: string;
  schoolHours: string;
  totalSeats: number;
  currentStudentsBase: number;
  keyFeatures: string[];
  affiliationNo: string;
  establishedYear: string;
  domain: string;
  heroEyebrow: string;
  heroTitle: string;
  heroHighlight: string;
  heroSubtext: string;
  heroCtaLabel: string;
  heroSlides: HeroSlide[];
  awardsSlides: AwardSlide[];
  directorHeading: string;
  directorName: string;
  directorQualification: string;
  directorPhotoUrl: string;
  directorVisionCaption: string;
  directorMessage: string;
  aboutHeroTitle: string;
  aboutHeroHighlight: string;
  aboutHeroSubtext: string;
  aboutSections: AboutSection[];
  campusBlocks: CampusCard[];
  importantLinks: ImportantLink[];
  address: string;
  altAddress: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  altEmail: string;
  facebookUrl: string;
  youtubeUrl: string;
  mapsEmbedUrl: string;
  mapsDirectUrl: string;
  mapsAltUrl: string;
  jarvisEnabled: boolean;
  jarvisUrl: string;
  welcomeBannerEnabled: boolean;
  welcomeImageUrl: string;
  welcomeCaption: string;
  footerCopyright: string;
  theme: ThemeTokens;
  updatedAt?: string;
}

export interface GalleryItem {
  id: string;
  category: GalleryCategory;
  title: string;
  caption?: string;
  imageUrl: string;
  order: number;
  uploadedBy?: string;
  createdAt?: number;
}

export interface NoticeRecord {
  id: string;
  title: string;
  description: string;
  link?: string | null;
  category?: string;
  timestampMs: number;
}

export interface DisclosureRecord {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  size: number;
  chunks: number;
  timestampMs: number;
}

export type PaperLinkTuple = [label: string, url: string, notAvailable?: boolean];

export interface AcademicCatalog {
  pypData: {
    X: Record<string, PaperLinkTuple[]>;
    XII: Record<string, PaperLinkTuple[]>;
  };
  syllabusData: {
    SEC: Record<string, PaperLinkTuple[]>;
    SRSEC: Record<string, PaperLinkTuple[]>;
  };
}

export interface UserProfile {
  uid: string;
  erpId?: string;
  email: string;
  displayName: string;
  role: UserRole;
  phone?: string;
  className?: string;
  section?: string;
  rollNo?: string;
  batchCode?: string;
  employeeId?: string;
  designation?: string;
  department?: string;
  /** Strictly controls which subject marks a Teacher/Faculty can upload or edit. */
  assignedSubjects?: string[];
  /** Optional class restriction for Teacher/Faculty (empty = all classes for assigned subjects). */
  assignedClasses?: string[];
  photoUrl?: string;
  active: boolean;
  updatedAt?: string;
}

export interface FacultyRecord {
  id: string;
  name: string;
  designation: string;
  qualification: string;
  department: string;
  subjects?: string[];
  bio: string;
  email?: string;
  phone?: string;
  photoUrl?: string;
  order: number;
}

export interface StudentRecord {
  id: string;
  erpId?: string;
  uid?: string;
  name: string;
  className: string;
  batchCode?: string;
  section: string;
  rollNo: string;
  guardianName: string;
  phone: string;
  email?: string;
  admissionYear: string;
  dob?: string;
  bloodGroup?: string;
  address?: string;
  busRoute?: string;
  status: 'Active' | 'Alumni' | 'Transferred';
  remarks?: string;
}

export interface FeeRecord {
  id: string;
  studentId: string;
  studentErpId?: string;
  studentUid?: string;
  studentName: string;
  className: string;
  section: string;
  rollNo: string;
  feeType: 'Tuition' | 'Admission' | 'Transport' | 'Examination' | 'Library' | 'Annual' | 'Other';
  period: string;
  amount: number;
  paidAmount: number;
  dueDate: string;
  paidDate?: string;
  receiptNo?: string;
  paymentMode?: 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';
  status: 'Paid' | 'Partial' | 'Pending';
  remarks?: string;
  updatedBy: string;
  updatedAt: number;
}

export interface AdmissionInquiry {
  id: string;
  studentName: string;
  prevClass: string;
  targetClass: string;
  passingYear: string;
  phone: string;
  status: 'New' | 'Contacted' | 'Enrolled' | 'Closed';
  notes?: string;
  createdAt: number;
}

export type AttendanceStatus = 'present' | 'absent' | 'late';

export interface AttendanceRecord {
  id: string; // `${className}_${section}_${date}`
  className: string;
  section: string;
  date: string;
  records: Record<string, AttendanceStatus>;
  markedBy: string;
  updatedAt: number;
}

export interface StudyMaterial {
  id: string;
  title: string;
  className: string;
  subject: string;
  type: 'Notes' | 'Homework' | 'Assignment' | 'Question Bank' | 'Circular';
  description: string;
  linkUrl?: string;
  dueDate?: string;
  uploadedBy: string;
  createdAt: number;
}

export interface SubjectMark {
  subject: string;
  obtained: number;
  maxMarks: number;
  updatedBy?: string;
  updatedByUid?: string;
  updatedAt?: number;
}

export interface ExamResult {
  id: string;
  studentId: string;
  studentErpId?: string;
  studentUid?: string;
  studentName: string;
  rollNo: string;
  className: string;
  section: string;
  examName: string;
  term: string;
  marks: SubjectMark[];
  remarks?: string;
  /** When false, visible only to Staff/Admin/Owner as a draft. Defaults to true when omitted. */
  published?: boolean;
  publishedBy: string;
  updatedAt: number;
}

export interface TimetablePeriod {
  time: string;
  subject: string;
  teacher: string;
}

export interface TimetableEntry {
  id: string; // `${className}_${section}_${day}`
  className: string;
  section: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  periods: TimetablePeriod[];
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: 'Unread' | 'Resolved';
  createdAt: number;
}

export interface LeaveRequest {
  id: string;
  applicantUid: string;
  applicantErpId?: string;
  applicantName: string;
  applicantRole: UserRole;
  className?: string;
  section?: string;
  leaveType: 'Sick' | 'Casual' | 'Medical' | 'Urgent' | 'Other';
  fromDate: string;
  toDate: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  adminRemark?: string;
  phone?: string;
  createdAt: number;
  reviewedBy?: string;
  reviewedAt?: number;
}

export interface TransportRoute {
  id: string;
  routeCode: string;
  routeName: string;
  busNumber: string;
  driverName: string;
  driverPhone: string;
  stops: string;
  pickupTime: string;
  monthlyFee: number;
  capacity?: number;
  active: boolean;
}

export interface LibraryBook {
  id: string;
  code: string;
  title: string;
  author: string;
  category: string;
  shelf: string;
  totalCopies: number;
  availableCopies: number;
}

export interface LibraryIssue {
  id: string;
  bookId: string;
  bookCode: string;
  bookTitle: string;
  studentErpId: string;
  studentName: string;
  className?: string;
  issueDate: string;
  dueDate: string;
  returnDate?: string;
  status: 'Issued' | 'Returned';
  issuedBy: string;
}

export interface SchoolEvent {
  id: string;
  title: string;
  date: string;
  endDate?: string;
  category: 'Holiday' | 'Exam' | 'PTM' | 'Sports' | 'Cultural' | 'Academic';
  description: string;
  createdBy: string;
  createdAt: number;
}
