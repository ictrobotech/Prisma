import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import {
  coActivities as demoCoActivities,
  createDemoCoGrades,
  createDemoExtraGrades,
  createDemoExtraNotes,
  createDemoGrades,
  createDemoReportInfo,
  createDemoStudents,
  defaultSettings,
  demoSubjects,
  extraActivities,
  migrateGrades,
  migrateSettings,
  migrateSubjects,
} from '../data/demo';
import type {
  ArchiveEntry,
  CoActivity,
  CoGradeBook,
  ExtraGradeBook,
  ExtraNotes,
  GradeArchiveEntry,
  GradeBook,
  PeriodSnapshot,
  PeriodSnapshotBook,
  ReportInfoBook,
  SchoolSettings,
  Student,
  Subject,
  SubjectScore,
} from '../types';
import { archiveSubjectScores, createGradeArchive } from '../lib/gradeArchive';
import { createBlankPeriodData, getPeriodKey, getPeriodLabel } from '../lib/periods';

type ToastTone = 'success' | 'info' | 'error';
interface ToastMessage { id: number; message: string; tone: ToastTone }

interface AppContextValue {
  students: Student[];
  setStudents: Dispatch<SetStateAction<Student[]>>;
  archive: ArchiveEntry[];
  addArchive: (entry: Omit<ArchiveEntry, 'id' | 'deletedAt'>) => void;
  gradeArchive: GradeArchiveEntry[];
  setGradeArchive: Dispatch<SetStateAction<GradeArchiveEntry[]>>;
  archiveSubjectGrades: (subjectId: string, scores: Record<string, SubjectScore>) => void;
  subjects: Subject[];
  setSubjects: Dispatch<SetStateAction<Subject[]>>;
  grades: GradeBook;
  setGrades: Dispatch<SetStateAction<GradeBook>>;
  settings: SchoolSettings;
  setSettings: Dispatch<SetStateAction<SchoolSettings>>;
  periodSnapshots: PeriodSnapshotBook;
  changePeriod: (nextSettings: SchoolSettings) => void;
  coGrades: CoGradeBook;
  setCoGrades: Dispatch<SetStateAction<CoGradeBook>>;
  coActivities: CoActivity[];
  setCoActivities: Dispatch<SetStateAction<CoActivity[]>>;
  extraGrades: ExtraGradeBook;
  setExtraGrades: Dispatch<SetStateAction<ExtraGradeBook>>;
  extraNotes: ExtraNotes;
  setExtraNotes: Dispatch<SetStateAction<ExtraNotes>>;
  reportInfo: ReportInfoBook;
  setReportInfo: Dispatch<SetStateAction<ReportInfoBook>>;
  toast: ToastMessage | null;
  showToast: (message: string, tone?: ToastTone) => void;
  dismissToast: () => void;
  resetDemo: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function usePersistentState<T>(key: string, initialValue: T, migrate?: (savedValue: T) => T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(`rapor-labschool:v1:${key}`);
      if (!saved) return initialValue;
      const savedValue = JSON.parse(saved) as T;
      return migrate ? migrate(savedValue) : savedValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    localStorage.setItem(`rapor-labschool:v1:${key}`, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [students, setStudents] = usePersistentState<Student[]>('students', createDemoStudents());
  const [subjects, setSubjects] = usePersistentState<Subject[]>('subjects', demoSubjects, migrateSubjects);
  const [grades, setGrades] = usePersistentState<GradeBook>('grades', createDemoGrades(), migrateGrades);
  const [settings, setSettings] = usePersistentState<SchoolSettings>('settings', defaultSettings, migrateSettings);
  const [coGrades, setCoGrades] = usePersistentState<CoGradeBook>('co-grades', createDemoCoGrades());
  const [extraGrades, setExtraGrades] = usePersistentState<ExtraGradeBook>('extra-grades', createDemoExtraGrades());
  const [extraNotes, setExtraNotes] = usePersistentState<ExtraNotes>('extra-notes', createDemoExtraNotes());
  const [reportInfo, setReportInfo] = usePersistentState<ReportInfoBook>('report-info', createDemoReportInfo());
  const [archive, setArchive] = usePersistentState<ArchiveEntry[]>('archive', []);
  const [gradeArchive, setGradeArchive] = usePersistentState<GradeArchiveEntry[]>('grade-archive', createGradeArchive(createDemoStudents(), demoSubjects, createDemoGrades(), defaultSettings, new Date().toISOString()));
  const [coActivities, setCoActivities] = usePersistentState<CoActivity[]>('co-activities', demoCoActivities);
  const [periodSnapshots, setPeriodSnapshots] = usePersistentState<PeriodSnapshotBook>('period-snapshots', {});
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((message: string, tone: ToastTone = 'success') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const addArchive = useCallback((entry: Omit<ArchiveEntry, 'id' | 'deletedAt'>) => {
    const now = new Date();
    setArchive((current) => [{ ...entry, id: `${now.getTime()}-${current.length}`, deletedAt: now.toISOString() }, ...current]);
  }, [setArchive]);

  const archiveSubjectGrades = useCallback((subjectId: string, scores: Record<string, SubjectScore>) => {
    const subject = subjects.find((item) => item.id === subjectId);
    if (!subject) return;
    setGradeArchive((current) => archiveSubjectScores(current, { subject, students, scores, settings, archivedAt: new Date().toISOString() }));
  }, [subjects, students, settings, setGradeArchive]);

  const changePeriod = useCallback((nextSettings: SchoolSettings) => {
    const currentKey = getPeriodKey(settings);
    const nextKey = getPeriodKey(nextSettings);
    if (currentKey === nextKey) {
      setSettings(nextSettings);
      return;
    }
    const snapshot: PeriodSnapshot = { settings, savedAt: new Date().toISOString(), students, subjects, coActivities, grades, coGrades, extraGrades, extraNotes, reportInfo };
    const restored = periodSnapshots[nextKey];
    setPeriodSnapshots((current) => ({ ...current, [currentKey]: snapshot }));
    if (restored) {
      setStudents(restored.students);
      setSubjects(restored.subjects);
      setCoActivities(restored.coActivities);
      setGrades(restored.grades);
      setCoGrades(restored.coGrades);
      setExtraGrades(restored.extraGrades);
      setExtraNotes(restored.extraNotes);
      setReportInfo(restored.reportInfo);
    } else {
      const blank = createBlankPeriodData(students, subjects, coActivities);
      setStudents(blank.students);
      setGrades(blank.grades);
      setCoGrades(blank.coGrades);
      setExtraGrades(blank.extraGrades);
      setExtraNotes(blank.extraNotes);
      setReportInfo(blank.reportInfo);
    }
    setSettings(nextSettings);
    showToast(restored
      ? `Periode ${getPeriodLabel(nextSettings)} dimuat dari arsip. Data periode ${getPeriodLabel(settings)} tersimpan.`
      : `Periode ${getPeriodLabel(nextSettings)} dimulai dengan data kosong. Data periode ${getPeriodLabel(settings)} tersimpan di Laporan.`, 'info');
  }, [settings, students, subjects, coActivities, grades, coGrades, extraGrades, extraNotes, reportInfo, periodSnapshots, setPeriodSnapshots, setStudents, setSubjects, setCoActivities, setGrades, setCoGrades, setExtraGrades, setExtraNotes, setReportInfo, setSettings, showToast]);

  const resetDemo = useCallback(() => {
    const demoStudents = createDemoStudents();
    setStudents(demoStudents);
    setSubjects(demoSubjects);
    setCoActivities(demoCoActivities);
    const demoGrades = createDemoGrades(demoStudents, demoSubjects);
    setGrades(demoGrades);
    setSettings(defaultSettings);
    setCoGrades(createDemoCoGrades(demoStudents));
    const demoExtraGrades = createDemoExtraGrades(demoStudents);
    setExtraGrades(demoExtraGrades);
    setExtraNotes(createDemoExtraNotes(demoStudents, demoExtraGrades));
    setReportInfo(createDemoReportInfo(demoStudents));
    setArchive([]);
    setGradeArchive(createGradeArchive(demoStudents, demoSubjects, demoGrades, defaultSettings, new Date().toISOString()));
    setPeriodSnapshots({});
    showToast('Data demo berhasil dimuat ulang.');
  }, [setStudents, setSubjects, setCoActivities, setGrades, setSettings, setCoGrades, setExtraGrades, setExtraNotes, setReportInfo, setArchive, setGradeArchive, setPeriodSnapshots, showToast]);

  return (
    <AppContext.Provider value={{
      students,
      setStudents,
      archive,
      addArchive,
      gradeArchive,
      setGradeArchive,
      archiveSubjectGrades,
      subjects,
      setSubjects,
      grades,
      setGrades,
      settings,
      setSettings,
      periodSnapshots,
      changePeriod,
      coGrades,
      setCoGrades,
      coActivities,
      setCoActivities,
      extraGrades,
      setExtraGrades,
      extraNotes,
      setExtraNotes,
      reportInfo,
      setReportInfo,
      toast,
      showToast,
      dismissToast,
      resetDemo,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp harus digunakan di dalam AppProvider');
  return context;
}

export { extraActivities };
