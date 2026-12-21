import { extraActivities } from '../data/demo';
import { getSummativeFields } from './assessments';
import type { CoActivity, CoGradeBook, ExtraGradeBook, ExtraNotes, GradeBook, ReportInfoBook, SchoolSettings, Student, Subject } from '../types';

export type PeriodFields = Pick<SchoolSettings, 'academicYear' | 'semester'>;

export function getPeriodKey(period: PeriodFields) {
  return `${period.academicYear}|${period.semester}`;
}

export function getPeriodLabel(period: PeriodFields) {
  return `${period.academicYear} • ${period.semester}`;
}

export function createBlankPeriodData(students: Student[], subjects: Subject[], coActivities: CoActivity[]) {
  const blankStudents: Student[] = students.map((student) => ({ ...student, attendance: { sick: 0, permission: 0, absent: 0 } }));
  const grades: GradeBook = Object.fromEntries(students.map((student) => [student.id, Object.fromEntries(subjects.map((subject) => [subject.id, {
    formative: Object.fromEntries(subject.objectives.map((objective) => [objective.id, null])),
    summative: Object.fromEntries(getSummativeFields(subject).map((field) => [field.key, null])),
  }]))]));
  const coGrades: CoGradeBook = Object.fromEntries(students.map((student) => [student.id, Object.fromEntries(coActivities.map((activity) => [activity.id, null]))]));
  const extraGrades: ExtraGradeBook = Object.fromEntries(students.map((student) => [student.id, Object.fromEntries(extraActivities.map((activity) => [activity.id, null]))]));
  const extraNotes: ExtraNotes = Object.fromEntries(students.map((student) => [student.id, {}]));
  const reportInfo: ReportInfoBook = Object.fromEntries(students.map((student) => [student.id, { bkNote: '', decision: 'Belum ditetapkan' as const }]));
  return { students: blankStudents, grades, coGrades, extraGrades, extraNotes, reportInfo };
}
