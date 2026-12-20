import type { GradeArchiveEntry, GradeBook, SchoolSettings, Score, Student, Subject, SubjectScore } from '../types';

function keepEnteredScores(next: Record<string, Score>, archived: Record<string, Score> = {}) {
  return { ...archived, ...Object.fromEntries(Object.entries(next).filter(([, value]) => typeof value === 'number')) };
}

export function mergeArchivedScore(archived: SubjectScore | undefined, current: SubjectScore): SubjectScore {
  return {
    formative: keepEnteredScores(current.formative, archived?.formative),
    summative: keepEnteredScores(current.summative, archived?.summative),
  };
}

function hasEnteredScore(score: SubjectScore) {
  return [...Object.values(score.formative), ...Object.values(score.summative)].some((value) => typeof value === 'number');
}

export function archiveSubjectScores(entries: GradeArchiveEntry[], input: {
  subject: Subject;
  students: Student[];
  scores: Record<string, SubjectScore>;
  settings: Pick<SchoolSettings, 'academicYear' | 'semester'>;
  archivedAt: string;
}): GradeArchiveEntry[] {
  const archived = new Map(entries.map((entry) => [entry.id, entry]));
  input.students.forEach((student) => {
    const current = input.scores[student.id];
    if (!current) return;
    const id = `${input.settings.academicYear}|${input.settings.semester}|${input.subject.id}|${student.id}`;
    const score = mergeArchivedScore(archived.get(id)?.score, current);
    if (!hasEnteredScore(score)) return;
    archived.set(id, {
      id,
      academicYear: input.settings.academicYear,
      semester: input.settings.semester,
      subjectId: input.subject.id,
      subjectName: input.subject.name,
      studentId: student.id,
      studentName: student.name,
      nisn: student.nisn,
      score,
      archivedAt: input.archivedAt,
    });
  });
  return [...archived.values()];
}

export function createGradeArchive(students: Student[], subjects: Subject[], grades: GradeBook, settings: Pick<SchoolSettings, 'academicYear' | 'semester'>, archivedAt: string): GradeArchiveEntry[] {
  return subjects.reduce<GradeArchiveEntry[]>((entries, subject) => {
    const scores: Record<string, SubjectScore> = {};
    students.forEach((student) => {
      const score = grades[student.id]?.[subject.id];
      if (score) scores[student.id] = score;
    });
    return archiveSubjectScores(entries, { subject, students, scores, settings, archivedAt });
  }, []);
}
