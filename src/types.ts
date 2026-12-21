export type Gender = 'L' | 'P';
export type Score = number | null;

export interface Student {
  id: string;
  nis: string;
  nisn: string;
  name: string;
  gender: Gender;
  birthPlace: string;
  birthDate: string;
  religion: string;
  previousSchool: string;
  address: string;
  fatherName: string;
  motherName: string;
  fatherJob: string;
  motherJob: string;
  parentPhone: string;
  attendance: {
    sick: number;
    permission: number;
    absent: number;
  };
}

export interface LearningObjective {
  id: string;
  description: string;
}

export interface Subject {
  id: string;
  name: string;
  shortName: string;
  color: string;
  teacher: string;
  objectives: LearningObjective[];
  scopes: string[];
}

export interface SubjectScore {
  formative: Record<string, Score>;
  summative: Record<string, Score>;
}

export type GradeBook = Record<string, Record<string, SubjectScore>>;

export interface SchoolSettings {
  schoolName: string;
  npsn: string;
  address: string;
  village: string;
  district: string;
  city: string;
  province: string;
  postalCode: string;
  website: string;
  email: string;
  headmaster: string;
  headmasterNip: string;
  homeroomTeacher: string;
  homeroomNip: string;
  className: string;
  phase: string;
  semester: string;
  academicYear: string;
  reportPlaceDate: string;
}

export type CoLevel = 'Berkembang' | 'Berkembang Sesuai Harapan' | 'Sangat Berkembang';
export type ExtraLevel = 'Cukup Berkembang' | 'Mulai Berkembang' | 'Berkembang' | 'Sangat Berkembang';

export interface CoActivity {
  id: string;
  title: string;
  shortTitle: string;
  descriptions: Record<CoLevel, string>;
}

export interface ExtraActivity {
  id: string;
  name: string;
}

export type CoGradeBook = Record<string, Record<string, CoLevel | null>>;
export type ExtraGradeBook = Record<string, Record<string, ExtraLevel | null>>;
export type ExtraNotes = Record<string, Record<string, string>>;

export interface ReportInfo {
  bkNote: string;
  decision: 'Belum ditetapkan' | 'Naik ke Kelas' | 'Tinggal Kelas';
}

export type ReportInfoBook = Record<string, ReportInfo>;

export interface ArchiveEntry {
  id: string;
  deletedAt: string;
  kind: string;
  title: string;
  detail: string;
  deletedBy: string;
  role: string;
}

export interface GradeArchiveEntry {
  id: string;
  academicYear: string;
  semester: string;
  subjectId: string;
  subjectName: string;
  studentId: string;
  studentName: string;
  nisn: string;
  score: SubjectScore;
  archivedAt: string;
}

export interface PeriodSnapshot {
  settings: SchoolSettings;
  savedAt: string;
  students: Student[];
  subjects: Subject[];
  coActivities: CoActivity[];
  grades: GradeBook;
  coGrades: CoGradeBook;
  extraGrades: ExtraGradeBook;
  extraNotes: ExtraNotes;
  reportInfo: ReportInfoBook;
}

export type PeriodSnapshotBook = Record<string, PeriodSnapshot>;
