import { useEffect, useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  ArrowDownToLine,
  BookOpenCheck,
  Check,
  ChevronRight,
  ClipboardPenLine,
  Save,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/UI';
import { average, formatScore, getFormativeAverage, getSubjectNarrative, getSummativeAverage } from '../lib/calculations';
import { getSummativeFields } from '../lib/assessments';
import { downloadExcel } from '../lib/download';
import type { Score, SubjectScore } from '../types';

type AssessmentMode = 'formatif' | 'sumatif';

function ScoreInput({ value, onChange, label, readOnly }: { value: Score; onChange: (value: Score) => void; label: string; readOnly: boolean }) {
  return <input className={`score-input ${value === null ? 'score-input--empty' : ''}`} type="number" min="0" max="100" step="1" inputMode="numeric" aria-label={label} readOnly={readOnly} value={value ?? ''} onChange={(event) => {
    if (event.target.value === '') return onChange(null);
    const number = Number(event.target.value);
    if (Number.isFinite(number)) onChange(Math.min(100, Math.max(0, number)));
  }} />;
}

export function Assessments() {
  const { students, subjects, grades, setGrades, settings, showToast, archiveSubjectGrades } = useApp();
  const { session } = useAuth();
  const role = session?.role;
  const readOnly = role === 'wali';
  const visibleSubjects = session?.role === 'guru' ? subjects.filter((item) => item.id === session.subjectId) : subjects;
  const [subjectId, setSubjectId] = useState(visibleSubjects.find((subject) => subject.id === 'matematika')?.id ?? visibleSubjects[0]?.id ?? '');
  const subject = visibleSubjects.find((item) => item.id === subjectId) ?? visibleSubjects[0];
  const [mode, setMode] = useState<AssessmentMode>('formatif');
  const [draft, setDraft] = useState<Record<string, SubjectScore>>(() => Object.fromEntries(students.map((student) => [student.id, grades[student.id]?.[subjectId] ?? { formative: {}, summative: {} }])));
  const [dirty, setDirty] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id ?? '');

  useEffect(() => {
    setDraft(Object.fromEntries(students.map((student) => [student.id, grades[student.id]?.[subjectId] ?? { formative: {}, summative: {} }])));
    setDirty(false);
  }, [subjectId]);

  const summativeFields = useMemo(() => subject ? getSummativeFields(subject) : [], [subject]);
  const activeFields = mode === 'formatif' ? subject?.objectives.map((objective) => objective.id) ?? [] : summativeFields.map((field) => field.key);

  const metrics = useMemo(() => {
    const values = students.map((student) => mode === 'formatif' ? getFormativeAverage(draft[student.id]) : getSummativeAverage(draft[student.id]));
    const validValues = values.filter((value): value is number => value !== null);
    const filled = students.reduce((sum, student) => sum + activeFields.filter((key) => {
      const score = draft[student.id];
      return typeof (mode === 'formatif' ? score?.formative[key] : score?.summative[key]) === 'number';
    }).length, 0);
    const expected = students.length * activeFields.length;
    return {
      average: average(values),
      highest: validValues.length ? Math.max(...validValues) : null,
      completion: expected ? Math.round((filled / expected) * 100) : 0,
    };
  }, [students, draft, mode, activeFields]);

  if (!subject) return null;
  const selectedStudent = students.find((student) => student.id === selectedStudentId) ?? students[0];
  const narrative = selectedStudent ? getSubjectNarrative(subject, draft[selectedStudent.id]) : null;

  const changeSubject = (nextId: string) => {
    if (dirty && !window.confirm('Perubahan nilai belum disimpan. Tetap pindah mata pelajaran?')) return;
    setSubjectId(nextId);
  };

  const updateScore = (studentId: string, key: string, value: Score) => {
    setDraft((current) => {
      const existing = current[studentId] ?? { formative: {}, summative: {} };
      const scoreType = mode === 'formatif' ? 'formative' : 'summative';
      return { ...current, [studentId]: { ...existing, [scoreType]: { ...existing[scoreType], [key]: value } } };
    });
    setDirty(true);
  };

  const saveGrades = () => {
    setGrades((current) => ({ ...current, ...Object.fromEntries(Object.entries(draft).map(([studentId, score]) => [studentId, { ...current[studentId], [subject.id]: score }])) }));
    archiveSubjectGrades(subject.id, draft);
    setDirty(false);
    showToast(`Nilai ${subject.name} berhasil disimpan.`);
  };

  const exportGrades = () => {
    const headers = mode === 'formatif' ? subject.objectives.map((_, index) => `TP ${index + 1}`) : summativeFields.map((field) => `${field.label} ${field.kind}`);
    downloadExcel(`nilai-${mode}-${subject.id}.xlsx`, [
      ['No', 'NIS', 'NISN', 'Nama Murid', ...headers, 'Rata-rata'],
      ...students.map((student, index) => {
        const score = draft[student.id];
        const values = activeFields.map((key) => mode === 'formatif' ? score?.formative[key] : score?.summative[key]);
        return [index + 1, student.nis, student.nisn, student.name, ...values, mode === 'formatif' ? getFormativeAverage(score) : getSummativeAverage(score)];
      }),
    ], mode === 'formatif' ? 'Nilai Formatif' : 'Nilai Sumatif');
    showToast('Daftar nilai berhasil diekspor.');
  };

  const moveScoreFocus = (event: KeyboardEvent<HTMLTableElement>) => {
    const steps: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const step = steps[event.key];
    if (!step || !(event.target instanceof HTMLInputElement) || !event.target.classList.contains('score-input')) return;
    event.preventDefault();
    const inputs = Array.from(event.currentTarget.querySelectorAll<HTMLInputElement>('tbody .score-input'));
    const columns = activeFields.length;
    const index = inputs.indexOf(event.target);
    const column = (index % columns) + step[1];
    if (column < 0 || column >= columns) return;
    const next = inputs[(Math.floor(index / columns) + step[0]) * columns + column];
    next?.focus();
    next?.select();
  };

  const pageTitle = role === 'guru' ? 'Input Nilai' : 'Nilai';
  const pageDescription = role === 'guru' ? 'Masukkan asesmen per tujuan pembelajaran dengan perhitungan nilai akhir otomatis.' : role === 'wali' ? 'Lihat nilai asesmen per tujuan pembelajaran yang diinput oleh guru mapel.' : 'Edit nilai asesmen per tujuan pembelajaran yang diinput oleh guru mapel.';

  return (
    <div>
      <PageHeader eyebrow="Asesmen intrakurikuler" title={pageTitle} description={pageDescription} actions={readOnly ? undefined : <><button className="button button--secondary" onClick={exportGrades}><ArrowDownToLine size={17} /> Ekspor Excel</button><button className="button button--primary" onClick={saveGrades} disabled={!dirty}><Save size={17} /> {dirty ? 'Simpan Nilai' : 'Tersimpan'}</button></>} />

      <section className="subject-workspace card">
        <div className="subject-selector">
          <span className="subject-selector__icon" style={{ backgroundColor: `${subject.color}18`, color: subject.color }}><BookOpenCheck size={23} /></span>
          <div><label htmlFor="subject-select">Mata Pelajaran</label><select id="subject-select" value={subject.id} onChange={(event) => changeSubject(event.target.value)}>{visibleSubjects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><span>Guru: {subject.teacher}</span></div>
        </div>
        <div className="subject-workspace__meta"><span>Kelas<strong>{settings.className}</strong></span><span>Fase<strong>{settings.phase}</strong></span><span>Semester<strong>{settings.semester}</strong></span><span>Tahun<strong>{settings.academicYear}</strong></span></div>
      </section>

      <section className="assessment-summary">
        <div><span>Rata-rata {mode}</span><strong>{formatScore(metrics.average)}</strong><small>dari skala 100</small></div>
        <div><span>Nilai tertinggi</span><strong>{formatScore(metrics.highest)}</strong><small>Rata-Rata Per Murid</small></div>
        <div><span>Kelengkapan asesmen</span><strong>{metrics.completion}%</strong><small>{activeFields.length} Komponen Per Murid</small></div>
      </section>

      <section className="card table-card assessment-card">
        <div className="assessment-tabs-row">
          <div className="segmented-tabs">
            <button className={mode === 'formatif' ? 'active' : ''} onClick={() => setMode('formatif')}><ClipboardPenLine size={17} /> Asesmen Formatif<span>{subject.objectives.length} TP</span></button>
            <button className={mode === 'sumatif' ? 'active' : ''} onClick={() => setMode('sumatif')}><Check size={17} /> Asesmen Sumatif<span>{summativeFields.length} Nilai</span></button>
          </div>
          <span className="autosave-note"><i className={dirty ? 'unsaved' : ''} />{readOnly ? 'Mode lihat: nilai diubah oleh guru mapel' : dirty ? 'Ada perubahan belum disimpan' : 'Seluruh perubahan telah disimpan'}</span>
        </div>
        <div className="assessment-context">
          <p>{mode === 'formatif' ? 'Nilai per tujuan pembelajaran. Arahkan kursor ke judul TP untuk melihat deskripsi.' : 'Setiap lingkup materi memiliki asesmen tes dan non tes, termasuk Sumatif Tengah Semester (STS) dan Sumatif Akhir Semester (SAS).'}</p>
          <span>Skala Nilai <strong>0–100</strong></span>
        </div>
        <div className="table-scroll">
          <table className="data-table assessment-table" onKeyDown={moveScoreFocus}>
            {mode === 'formatif' ? (
              <thead><tr><th>No</th><th>Nama Murid</th>{subject.objectives.map((objective, index) => <th key={objective.id} title={objective.description}><span>TP {index + 1}</span><small>{objective.description}</small></th>)}<th>Rata-rata</th></tr></thead>
            ) : (
              <thead><tr><th rowSpan={2}>No</th><th rowSpan={2}>Nama Murid</th>{subject.scopes.map((scope, index) => <th colSpan={2} key={scope} title={scope}>LM {index + 1}</th>)}<th colSpan={2} title="Sumatif Tengah Semester">STS</th><th colSpan={2} title="Sumatif Akhir Semester">SAS</th><th rowSpan={2}>Rata-rata</th></tr><tr>{summativeFields.map((field) => <th key={field.key} title={field.group}>{field.kind}</th>)}</tr></thead>
            )}
            <tbody>{students.map((student, index) => {
              const score = draft[student.id];
              const currentAverage = mode === 'formatif' ? getFormativeAverage(score) : getSummativeAverage(score);
              return <tr key={student.id} className={selectedStudent?.id === student.id ? 'row-selected' : ''}>
                <td className="muted">{index + 1}</td>
                <td><button className="assessment-student" onClick={() => setSelectedStudentId(student.id)}><div><strong>{student.name}</strong><span>{student.nisn}</span></div><ChevronRight size={14} /></button></td>
                {activeFields.map((key) => <td key={key}><ScoreInput value={mode === 'formatif' ? score?.formative[key] ?? null : score?.summative[key] ?? null} onChange={(value) => updateScore(student.id, key, value)} label={`${student.name} — ${key}`} readOnly={readOnly} /></td>)}
                <td><span className="average-badge">{formatScore(currentAverage)}</span></td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        <footer className="table-footer"><span>Kosongkan sel jika asesmen belum dilakukan. Sel kosong tidak dihitung.</span><strong>{students.length} Peserta Didik</strong></footer>
      </section>

      {selectedStudent && <section className="card narrative-card">
        <header className="card__header"><div><h2><Sparkles size={19} /> Deskripsi Capaian Otomatis</h2><p>Diambil dari TP dengan nilai tertinggi dan terendah pada asesmen formatif.</p></div><select value={selectedStudent.id} onChange={(event) => setSelectedStudentId(event.target.value)} aria-label="Pilih murid untuk pratinjau deskripsi">{students.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}</select></header>
        {narrative ? <div className="narrative-grid"><div className="narrative-box narrative-box--strength"><span><TrendingUp size={18} /> Capaian Tertinggi</span><p>{narrative.strength}.</p></div><div className="narrative-box narrative-box--improvement"><span><TrendingDown size={18} /> Perlu Bimbingan</span><p>{narrative.improvement}.</p></div></div> : <p className="narrative-empty">Isi asesmen formatif untuk membuat deskripsi capaian.</p>}
      </section>}
    </div>
  );
}
