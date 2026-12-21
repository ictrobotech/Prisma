import { average, getClassRanking, getClassSubjectAverage, getFinalGrade, getFormativeAverage, getStudentAverage, getSubjectNarrative, getSummativeAverage } from './calculations';
import type { RankedStudent } from './calculations';
import type { SheetCell, SheetData } from './download';
import { extraActivities } from '../data/demo';
import type { CoActivity, CoGradeBook, ExtraGradeBook, ExtraNotes, GradeBook, ReportInfo, ReportInfoBook, SchoolSettings, Student, Subject, SubjectScore } from '../types';

export interface RaporData {
  students: Student[];
  subjects: Subject[];
  grades: GradeBook;
  settings: SchoolSettings;
  coActivities: CoActivity[];
  coGrades: CoGradeBook;
  extraGrades: ExtraGradeBook;
  extraNotes: ExtraNotes;
  reportInfo: ReportInfoBook;
}

export interface SummativeColumn {
  key: string;
  label: string;
  kind: 'Tes' | 'Non Tes';
}

export function getSummativeColumns(subjects: Subject[]): SummativeColumn[] {
  const scopeCount = Math.max(0, ...subjects.map((subject) => subject.scopes.length));
  const items = [
    ...Array.from({ length: scopeCount }, (_, index) => ({ key: `lm${index + 1}`, label: `LM ${index + 1}` })),
    { key: 'sts', label: 'STS' },
    { key: 'sas', label: 'SAS' },
  ];
  return items.flatMap((item) => [
    { key: `${item.key}-tes`, label: item.label, kind: 'Tes' as const },
    { key: `${item.key}-nontes`, label: item.label, kind: 'Non Tes' as const },
  ]);
}

export function getCompetencyParts(student: Student, subject: Subject, score?: SubjectScore): string[] {
  const narrative = getSubjectNarrative(subject, score);
  if (!narrative) return ['Belum ada capaian yang dapat dideskripsikan.'];
  const strength = `${narrative.strength.charAt(0).toLowerCase()}${narrative.strength.slice(1)}`;
  return [`Ananda ${student.name} ${strength}.`, `${narrative.improvement}.`];
}

export function getCompetencyText(student: Student, subject: Subject, score?: SubjectScore): string {
  return getCompetencyParts(student, subject, score).join(' ');
}

export function getAssessedExtras(data: RaporData, studentId: string) {
  return extraActivities.filter((activity) => data.extraGrades[studentId]?.[activity.id]);
}

export function getReportInfo(data: RaporData, studentId: string): ReportInfo {
  return data.reportInfo[studentId] ?? { bkNote: '', decision: 'Belum ditetapkan' };
}

export function getRankMap(data: RaporData) {
  return new Map(getClassRanking(data.students, data.subjects, data.grades).map((row) => [row.studentId, row]));
}

export function getClassTotalAverage(rankMap: Map<string, RankedStudent>) {
  return average([...rankMap.values()].map((row) => row.total).filter((total) => total > 0));
}

function classNumber(data: RaporData, studentId: string) {
  return data.students.findIndex((student) => student.id === studentId) + 1;
}

export function buildRaporSheets(data: RaporData, targets: Student[]): SheetData[] {
  const { settings, subjects, grades, coActivities, coGrades, extraGrades, extraNotes } = data;
  const showDecision = settings.semester === 'Genap';
  const rankMap = getRankMap(data);
  const summativeColumns = getSummativeColumns(subjects);
  const single = targets.length === 1 ? targets[0] : null;

  const identity: SheetCell[][] = [
    ['Keterangan', 'Isi'],
    ['Sekolah', settings.schoolName],
    ['NPSN', settings.npsn],
    ['Alamat', settings.address],
    ['Kelas', settings.className],
    ['Fase', settings.phase],
    ['Semester', settings.semester],
    ['Tahun Pelajaran', settings.academicYear],
    ['Wali Kelas', settings.homeroomTeacher],
    ['Kepala Sekolah', settings.headmaster],
    ...(single ? [['Nama Peserta Didik', single.name], ['NIS', single.nis], ['NISN', single.nisn]] : []),
  ];

  const intrakurikuler: SheetCell[][] = [
    ['No', 'NIS', 'NISN', 'Nama Murid', 'Muatan Pelajaran', 'Rata-rata Formatif', 'Rata-rata Sumatif', 'Nilai Akhir', 'Capaian Kompetensi'],
    ...targets.flatMap((student): SheetCell[][] => subjects.map((subject) => {
      const score = grades[student.id]?.[subject.id];
      return [classNumber(data, student.id), student.nis, student.nisn, student.name, subject.name, getFormativeAverage(score), getSummativeAverage(score), getFinalGrade(score), getCompetencyText(student, subject, score)];
    })),
  ];

  const tujuanPembelajaran: SheetCell[][] = [
    ['No', 'NISN', 'Nama Murid', 'Muatan Pelajaran', 'Tujuan Pembelajaran', 'Nilai Formatif'],
    ...targets.flatMap((student): SheetCell[][] => subjects.flatMap((subject) => subject.objectives.map((objective) => [
      classNumber(data, student.id),
      student.nisn,
      student.name,
      subject.name,
      objective.description,
      grades[student.id]?.[subject.id]?.formative[objective.id] ?? null,
    ]))),
  ];

  const sumatif: SheetCell[][] = [
    ['No', 'NISN', 'Nama Murid', 'Muatan Pelajaran', ...summativeColumns.map((column) => `${column.label} ${column.kind}`), 'Rata-rata Sumatif'],
    ...targets.flatMap((student): SheetCell[][] => subjects.map((subject) => {
      const score = grades[student.id]?.[subject.id];
      return [classNumber(data, student.id), student.nisn, student.name, subject.name, ...summativeColumns.map((column) => score?.summative[column.key] ?? null), getSummativeAverage(score)];
    })),
  ];

  const kokurikuler: SheetCell[][] = [
    ['No', 'NISN', 'Nama Murid', 'Kegiatan', 'Capaian', 'Deskripsi'],
    ...targets.flatMap((student): SheetCell[][] => coActivities.map((activity) => {
      const level = coGrades[student.id]?.[activity.id] ?? null;
      return [classNumber(data, student.id), student.nisn, student.name, activity.title, level ?? 'Belum Dinilai', level ? activity.descriptions[level] : 'Belum ada deskripsi capaian.'];
    })),
  ];

  const ekstrakurikuler: SheetCell[][] = [
    ['No', 'NISN', 'Nama Murid', 'Ekstrakurikuler', 'Predikat', 'Keterangan'],
    ...targets.flatMap((student): SheetCell[][] => {
      const assessed = getAssessedExtras(data, student.id);
      if (!assessed.length) return [[classNumber(data, student.id), student.nisn, student.name, '-', '-', 'Belum ada penilaian ekstrakurikuler.']];
      return assessed.map((activity) => [classNumber(data, student.id), student.nisn, student.name, activity.name, extraGrades[student.id]?.[activity.id] ?? null, extraNotes[student.id]?.[activity.id] ?? '']);
    }),
  ];

  const kehadiran: SheetCell[][] = [
    ['No', 'NISN', 'Nama Murid', 'Sakit (hari)', 'Izin (hari)', 'Tanpa Keterangan (hari)'],
    ...targets.map((student) => [classNumber(data, student.id), student.nisn, student.name, student.attendance.sick, student.attendance.permission, student.attendance.absent]),
  ];

  const deskripsi: SheetCell[][] = [
    ['No', 'NISN', 'Nama Murid', 'Deskripsi Wali Kelas / BK', ...(showDecision ? ['Keputusan'] : [])],
    ...targets.map((student): SheetCell[] => {
      const report = getReportInfo(data, student.id);
      return [classNumber(data, student.id), student.nisn, student.name, report.bkNote || 'Tidak ada catatan.', ...(showDecision ? [report.decision] : [])];
    }),
  ];

  const rekapNilai: SheetCell[][] = [
    ['No', 'NISN', 'Nama Murid', ...subjects.map((subject) => subject.shortName), 'Jumlah', 'Rata-rata', 'Capaian Kelas'],
    ...targets.map((student): SheetCell[] => {
      const row = rankMap.get(student.id);
      return [classNumber(data, student.id), student.nisn, student.name, ...subjects.map((subject) => getFinalGrade(grades[student.id]?.[subject.id])), row?.total ?? null, getStudentAverage(student.id, subjects, grades), row?.rank ?? null];
    }),
    ['', '', 'RATA-RATA', ...subjects.map((subject) => getClassSubjectAverage(subject.id, data.students, grades)), getClassTotalAverage(rankMap), '', ''],
  ];

  return [
    { name: 'Identitas', rows: identity },
    { name: 'TP & Formatif', rows: tujuanPembelajaran },
    { name: 'Intrakurikuler', rows: intrakurikuler },
    { name: 'Sumatif', rows: sumatif },
    { name: 'Ekstrakurikuler', rows: ekstrakurikuler },
    { name: 'Kokurikuler', rows: kokurikuler },
    { name: 'Deskripsi WK-BK', rows: deskripsi },
    { name: 'Kehadiran', rows: kehadiran },
    { name: 'Rekap Nilai', rows: rekapNilai },
  ];
}
