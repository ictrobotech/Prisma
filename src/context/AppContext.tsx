import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import {
  coActivities,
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
  CoGradeBook,
  ExtraGradeBook,
  ExtraNotes,
  GradeBook,
  ReportInfoBook,
  SchoolSettings,
  Student,
  Subject,
} from '../types';

type ToastTone = 'success' | 'info' | 'error';
interface ToastMessage { id: number; message: string; tone: ToastTone }

interface AppContextValue {
  students: Student[];
  setStudents: Dispatch<SetStateAction<Student[]>>;
  archive: ArchiveEntry[];
  addArchive: (entry: Omit<ArchiveEntry, 'id' | 'deletedAt'>) => void;
  subjects: Subject[];
  setSubjects: Dispatch<SetStateAction<Subject[]>>;
  grades: GradeBook;
  setGrades: Dispatch<SetStateAction<GradeBook>>;
  settings: SchoolSettings;
  setSettings: Dispatch<SetStateAction<SchoolSettings>>;
  coGrades: CoGradeBook;
  setCoGrades: Dispatch<SetStateAction<CoGradeBook>>;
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
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((message: string, tone: ToastTone = 'success') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const addArchive = useCallback((entry: Omit<ArchiveEntry, 'id' | 'deletedAt'>) => {
    const now = new Date();
    setArchive((current) => [{ ...entry, id: `${now.getTime()}-${current.length}`, deletedAt: now.toISOString() }, ...current]);
  }, [setArchive]);

  const resetDemo = useCallback(() => {
    const demoStudents = createDemoStudents();
    setStudents(demoStudents);
    setSubjects(demoSubjects);
    setGrades(createDemoGrades(demoStudents, demoSubjects));
    setSettings(defaultSettings);
    setCoGrades(createDemoCoGrades(demoStudents));
    const demoExtraGrades = createDemoExtraGrades(demoStudents);
    setExtraGrades(demoExtraGrades);
    setExtraNotes(createDemoExtraNotes(demoStudents, demoExtraGrades));
    setReportInfo(createDemoReportInfo(demoStudents));
    setArchive([]);
    showToast('Data demo berhasil dimuat ulang.');
  }, [setStudents, setSubjects, setGrades, setSettings, setCoGrades, setExtraGrades, setExtraNotes, setReportInfo, setArchive, showToast]);

  return (
    <AppContext.Provider value={{
      students,
      setStudents,
      archive,
      addArchive,
      subjects,
      setSubjects,
      grades,
      setGrades,
      settings,
      setSettings,
      coGrades,
      setCoGrades,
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

export { coActivities, extraActivities };
