import { useMemo, useState } from 'react';
import { CheckCircle2, ChevronRight, Download, Search, Sparkles, Trophy } from 'lucide-react';
import { extraActivities, useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/UI';
import { downloadCsv } from '../lib/download';
import { extraLevels, makeExtraDescription } from '../lib/narratives';
import type { ExtraLevel } from '../types';

export function Extracurricular() {
  const { students, extraGrades, setExtraGrades, extraNotes, setExtraNotes, settings, showToast } = useApp();
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id ?? '');
  const [query, setQuery] = useState('');
  const { accounts } = useAuth();
  const tutorName = (activityId: string) => accounts.filter((account) => account.role === 'pembina' && account.activityId === activityId).map((account) => account.name).join(', ') || 'Pembina belum ditetapkan';
  const selectedStudent = students.find((student) => student.id === selectedStudentId) ?? students[0];
  const filteredStudents = useMemo(() => students.filter((student) => `${student.name} ${student.nisn}`.toLowerCase().includes(query.toLowerCase())), [students, query]);
  const assessedTotal = students.reduce((sum, student) => sum + extraActivities.filter((activity) => extraGrades[student.id]?.[activity.id]).length, 0);

  const updateLevel = (activityId: string, activityName: string, value: string) => {
    if (!selectedStudent) return;
    const level = (value || null) as ExtraLevel | null;
    setExtraGrades((current) => ({ ...current, [selectedStudent.id]: { ...current[selectedStudent.id], [activityId]: level } }));
    setExtraNotes((current) => ({ ...current, [selectedStudent.id]: { ...current[selectedStudent.id], [activityId]: level ? makeExtraDescription(selectedStudent.name, activityName, level) : '' } }));
  };

  const exportExtra = () => {
    downloadCsv('penilaian-ekstrakurikuler.csv', [
      ['No', 'NIS', 'NISN', 'Nama Murid', ...extraActivities.flatMap((activity) => [`${activity.name} - Predikat`, `${activity.name} - Keterangan`])],
      ...students.map((student, index) => [index + 1, student.nis, student.nisn, student.name, ...extraActivities.flatMap((activity) => [extraGrades[student.id]?.[activity.id] ?? '', extraNotes[student.id]?.[activity.id] ?? ''])]),
    ]);
    showToast('Penilaian ekstrakurikuler berhasil diekspor.');
  };

  return (
    <div>
      <PageHeader eyebrow="Pengembangan minat dan bakat" title="Ekstrakurikuler" description="Catat partisipasi, predikat, dan keterangan kegiatan untuk setiap peserta didik." actions={<button className="button button--secondary" onClick={exportExtra}><Download size={17} /> Ekspor CSV</button>} />

      <section className="extra-summary card"><div><span className="extra-summary__icon"><Trophy size={24} /></span><div><small>Pembinaan Kegiatan</small><h2>Kelas {settings.className}</h2><p>Semester {settings.semester} • {settings.academicYear}</p></div></div><div className="extra-summary__stats"><span><strong>{extraActivities.length}</strong>Kegiatan</span><span><strong>{students.length}</strong>Murid</span><span><strong>{assessedTotal}</strong>Penilaian Terisi</span></div><span className="autosave-note"><i />Tersimpan otomatis</span></section>

      <div className="extra-layout">
        <aside className="card extra-students">
          <div className="extra-students__header"><div><h2>Pilih Murid</h2><span>{students.length} Peserta Didik</span></div></div>
          <div className="table-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari murid..." /></div>
          <div className="extra-student-list">{filteredStudents.map((student) => {
            const count = extraActivities.filter((activity) => extraGrades[student.id]?.[activity.id]).length;
            return <button key={student.id} className={selectedStudent?.id === student.id ? 'active' : ''} onClick={() => setSelectedStudentId(student.id)}><div><strong>{student.name}</strong><span>{count} Kegiatan Dinilai</span></div>{count > 0 ? <CheckCircle2 size={16} /> : <ChevronRight size={16} />}</button>;
          })}</div>
        </aside>

        {selectedStudent && <section className="card extra-content">
          <header className="extra-content__header"><div className="selected-student-banner"><div><strong>{selectedStudent.name}</strong><span>NIS {selectedStudent.nis} • NISN {selectedStudent.nisn}</span></div></div><span className="status-pill status-pill--active">{extraActivities.filter((activity) => extraGrades[selectedStudent.id]?.[activity.id]).length} Kegiatan</span></header>
          <div className="extra-level-guide"><Sparkles size={17} /><span>Predikat:</span>{extraLevels.map((level) => <i key={level}>{level}</i>)}</div>
          <div className="extra-activity-grid">{extraActivities.map((activity, index) => {
            const level = extraGrades[selectedStudent.id]?.[activity.id] ?? '';
            const note = extraNotes[selectedStudent.id]?.[activity.id] ?? '';
            return <article key={activity.id} className={level ? 'assessed' : ''}><div className="extra-activity__top"><span className="extra-activity__number">{String(index + 1).padStart(2, '0')}</span><div><h3>{activity.name}</h3><p>{tutorName(activity.id)}</p></div><Trophy size={18} /></div><label className="form-field"><span>Predikat</span><select value={level} onChange={(event) => updateLevel(activity.id, activity.name, event.target.value)}><option value="">Belum Dinilai</option>{extraLevels.map((item) => <option key={item}>{item}</option>)}</select></label>{level && <label className="form-field"><span>Keterangan / Deskripsi</span><textarea rows={4} value={note} onChange={(event) => setExtraNotes((current) => ({ ...current, [selectedStudent.id]: { ...current[selectedStudent.id], [activity.id]: event.target.value } }))} /><small>Narasi otomatis dapat disesuaikan.</small></label>}</article>;
          })}</div>
        </section>}
      </div>
    </div>
  );
}
