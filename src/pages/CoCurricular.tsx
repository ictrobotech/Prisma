import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { CheckCircle2, ChevronRight, Copy, Info, Pencil, Shapes, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Modal, PageHeader } from '../components/UI';
import { getRoleLabel } from '../lib/access';
import type { CoActivity, CoLevel } from '../types';

const levels: CoLevel[] = ['Berkembang', 'Berkembang Sesuai Harapan', 'Sangat Berkembang'];

export function CoCurricular() {
  const { students, coGrades, setCoGrades, settings, showToast, coActivities, setCoActivities, addArchive } = useApp();
  const { session } = useAuth();
  const [editTarget, setEditTarget] = useState<CoActivity | null>(null);
  const [editForm, setEditForm] = useState({ title: '', shortTitle: '' });
  const [editError, setEditError] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id ?? '');
  const selectedStudent = students.find((student) => student.id === selectedStudentId) ?? students[0];

  const metrics = useMemo(() => {
    const counts = Object.fromEntries(levels.map((level) => [level, 0])) as Record<CoLevel, number>;
    let filled = 0;
    students.forEach((student) => coActivities.forEach((activity) => {
      const level = coGrades[student.id]?.[activity.id];
      if (level) { counts[level] += 1; filled += 1; }
    }));
    return { counts, completion: students.length ? Math.round((filled / (students.length * coActivities.length)) * 100) : 0 };
  }, [students, coGrades, coActivities]);

  const updateLevel = (studentId: string, activityId: string, level: CoLevel | null) => {
    setCoGrades((current) => ({ ...current, [studentId]: { ...current[studentId], [activityId]: level } }));
  };

  const copyNarrative = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Narasi berhasil disalin.');
    } catch {
      showToast('Browser tidak mengizinkan penyalinan otomatis.', 'error');
    }
  };

  const openEdit = (activity: CoActivity) => {
    setEditTarget(activity);
    setEditForm({ title: activity.title, shortTitle: activity.shortTitle });
    setEditError('');
  };

  const saveActivity = (event: FormEvent) => {
    event.preventDefault();
    if (!editTarget) return;
    const title = editForm.title.trim();
    const shortTitle = editForm.shortTitle.trim();
    if (!title || !shortTitle) {
      setEditError('Judul dan judul singkat wajib diisi.');
      return;
    }
    setCoActivities((current) => current.map((activity) => (activity.id === editTarget.id ? { ...activity, title, shortTitle } : activity)));
    setEditTarget(null);
    showToast('Judul kegiatan berhasil diperbarui.');
  };

  const deleteActivity = (activity: CoActivity) => {
    if (!window.confirm(`Hapus kegiatan "${activity.title}"? Seluruh capaian murid pada kegiatan ini ikut dihapus.`)) return;
    setCoActivities((current) => current.filter((item) => item.id !== activity.id));
    setCoGrades((current) => Object.fromEntries(Object.entries(current).map(([studentId, levels]) => [studentId, Object.fromEntries(Object.entries(levels).filter(([activityId]) => activityId !== activity.id))])));
    addArchive({ kind: 'Kegiatan Kokurikuler', title: activity.title, detail: `Kelas ${settings.className}`, deletedBy: session?.name ?? '-', role: session ? getRoleLabel(session.role) : '-' });
    showToast(`Kegiatan ${activity.shortTitle} telah dihapus.`, 'info');
  };

  return (
    <div>
      <PageHeader eyebrow="Penguatan profil lulusan" title="Penilaian Kokurikuler" description="Nilai lima kegiatan kokurikuler dan hasilkan narasi capaian secara otomatis." />

      <section className="co-summary-grid">
        <article className="co-summary-main"><span><Shapes size={24} /></span><div><small>Kelengkapan Penilaian</small><strong>{metrics.completion}%</strong><p>Kelas {settings.className} • Semester {settings.semester}</p></div><div className="co-progress-ring" style={{ '--progress': `${metrics.completion * 3.6}deg` } as React.CSSProperties}><CheckCircle2 size={25} /></div></article>
        {levels.map((level, index) => <article className={`co-level-stat co-level-stat--${index + 1}`} key={level}><span>0{index + 1}</span><div><strong>{metrics.counts[level]}</strong><p>{level}</p></div></article>)}
      </section>

      <section className="card table-card">
        <div className="assessment-tabs-row"><div><h2 className="section-title">Penilaian Murid</h2><p className="section-subtitle">Pilih capaian pada setiap kegiatan. Perubahan tersimpan otomatis.</p></div><span className="autosave-note"><i />Tersimpan Otomatis</span></div>
        <div className="table-scroll"><table className="data-table co-table"><thead><tr><th>No</th><th>Nama Murid</th>{coActivities.map((activity, index) => <th key={activity.id} title={activity.title}><span>Kegiatan {index + 1}</span><small>{activity.shortTitle}</small></th>)}</tr></thead><tbody>
          {students.map((student, index) => <tr key={student.id} className={selectedStudent?.id === student.id ? 'row-selected' : ''}><td className="muted">{index + 1}</td><td><button className="assessment-student" onClick={() => setSelectedStudentId(student.id)}><div><strong>{student.name}</strong><span>{student.nisn}</span></div><ChevronRight size={14} /></button></td>{coActivities.map((activity) => {
            const value = coGrades[student.id]?.[activity.id] ?? '';
            return <td key={activity.id}><select className={`level-select ${value ? `level-select--${levels.indexOf(value) + 1}` : ''}`} value={value} onChange={(event) => updateLevel(student.id, activity.id, event.target.value ? event.target.value as CoLevel : null)} aria-label={`${student.name} — ${activity.title}`}><option value="">Belum Dinilai</option>{levels.map((level) => <option key={level}>{level}</option>)}</select></td>;
          })}</tr>)}
        </tbody></table></div>
        <footer className="table-footer"><span>Tiga tingkat capaian: Berkembang, Berkembang Sesuai Harapan, Sangat Berkembang.</span><strong>{students.length} Murid × {coActivities.length} Kegiatan</strong></footer>
      </section>

      {selectedStudent && <section className="card co-narrative-section">
        <header className="card__header"><div><h2><Sparkles size={19} /> Pratinjau Narasi Rapor</h2><p>Narasi dipilih otomatis berdasarkan capaian setiap kegiatan.</p></div><select value={selectedStudent.id} onChange={(event) => setSelectedStudentId(event.target.value)}>{students.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}</select></header>
        <div className="selected-student-banner"><div><strong>{selectedStudent.name}</strong><span>NIS {selectedStudent.nis} • NISN {selectedStudent.nisn}</span></div><span>{coActivities.filter((activity) => coGrades[selectedStudent.id]?.[activity.id]).length}/{coActivities.length} Kegiatan Dinilai</span></div>
        <div className="co-narrative-list">{coActivities.map((activity, index) => {
          const level = coGrades[selectedStudent.id]?.[activity.id];
          return <article key={activity.id}><div className="co-narrative-list__top"><span>Kegiatan {index + 1}</span><div className="row-actions">{level && <span className={`level-pill level-pill--${levels.indexOf(level) + 1}`}>{level}</span>}<button type="button" onClick={() => openEdit(activity)} title="Edit judul kegiatan" aria-label={`Edit judul ${activity.shortTitle}`}><Pencil size={14} /></button><button type="button" className="danger" onClick={() => deleteActivity(activity)} title="Hapus kegiatan" aria-label={`Hapus kegiatan ${activity.shortTitle}`}><Trash2 size={14} /></button></div></div><h3>{activity.title}</h3><p>{level ? activity.descriptions[level] : 'Pilih capaian untuk menampilkan narasi.'}</p>{level && <button className="text-button" onClick={() => copyNarrative(activity.descriptions[level])}><Copy size={15} /> Salin Narasi</button>}</article>;
        })}</div>
        <div className="objective-info"><Info size={18} /><p>Narasi mengikuti pilihan capaian pada workbook acuan. Penyesuaian redaksi dapat dilakukan pada tahap integrasi backend.</p></div>
      </section>}
      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Kegiatan" description="Judul ini tampil pada penilaian, pratinjau narasi, dan rapor." footer={<><button className="button button--secondary" type="button" onClick={() => setEditTarget(null)}>Batal</button><button className="button button--primary" type="submit" form="co-activity-form"><Pencil size={16} /> Simpan Judul</button></>}>
        <form id="co-activity-form" className="co-activity-form" onSubmit={saveActivity}>
          <label className="form-field"><span>Judul Kegiatan</span><input value={editForm.title} onChange={(event) => setEditForm({ ...editForm, title: event.target.value })} required /></label>
          <label className="form-field"><span>Judul Singkat</span><input value={editForm.shortTitle} onChange={(event) => setEditForm({ ...editForm, shortTitle: event.target.value })} required /></label>
          {editError && <p className="login-error" role="alert">{editError}</p>}
        </form>
      </Modal>
    </div>
  );
}
