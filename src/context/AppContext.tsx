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
  ReportInfoBook,
  SchoolSettings,
  Student,
  Subject,
  SubjectScore,
} from '../types';
import { archiveSubjectScores, createGradeArchive } from '../lib/gradeArchive';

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
    showToast('Data demo berhasil dimuat ulang.');
  }, [setStudents, setSubjects, setCoActivities, setGrades, setSettings, setCoGrades, setExtraGrades, setExtraNotes, setReportInfo, setArchive, setGradeArchive, showToast]);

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
