import { useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  ClipboardPenLine,
  FileText,
  Layers3,
  ListChecks,
  Pencil,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel } from '../lib/access';
import { EmptyState, Modal, PageHeader } from '../components/UI';
import { getSummativeFields } from '../lib/assessments';

type EditorType = 'objective' | 'scope';
interface EditorState { type: EditorType; index: number | null; value: string }

export function Objectives() {
  const { subjects, setSubjects, setGrades, showToast, addArchive } = useApp();
  const { session } = useAuth();
  const visibleSubjects = session?.role === 'guru' ? subjects.filter((item) => item.id === session.subjectId) : subjects;
  const [subjectId, setSubjectId] = useState(visibleSubjects.find((subject) => subject.id === 'matematika')?.id ?? visibleSubjects[0]?.id ?? '');
  const [tab, setTab] = useState<EditorType>('objective');
  const [editor, setEditor] = useState<EditorState | null>(null);
  const subject = visibleSubjects.find((item) => item.id === subjectId) ?? visibleSubjects[0];

  if (!subject) return null;

  const openEditor = (type: EditorType, index: number | null = null) => {
    setEditor({ type, index, value: index === null ? '' : type === 'objective' ? subject.objectives[index].description : subject.scopes[index] });
  };

  const saveItem = () => {
    if (!editor?.value.trim()) return;
    const value = editor.value.trim();
    const isObjective = editor.type === 'objective';
    const newId = `${subject.id}-tp-${Date.now()}`;

    setSubjects((current) => current.map((item) => {
      if (item.id !== subject.id) return item;
      if (isObjective) {
        const objectives = editor.index === null
          ? [...item.objectives, { id: newId, description: value }]
          : item.objectives.map((objective, index) => index === editor.index ? { ...objective, description: value } : objective);
        return { ...item, objectives };
      }
      const scopes = editor.index === null ? [...item.scopes, value] : item.scopes.map((scope, index) => index === editor.index ? value : scope);
      return { ...item, scopes };
    }));

    if (editor.index === null) {
      setGrades((current) => Object.fromEntries(Object.entries(current).map(([studentId, studentGrades]) => {
        const score = studentGrades[subject.id];
        if (!score) return [studentId, studentGrades];
        const updatedScore = isObjective
          ? { ...score, formative: { ...score.formative, [newId]: null } }
          : { ...score, summative: { ...score.summative, [`lm${subject.scopes.length + 1}-tes`]: null, [`lm${subject.scopes.length + 1}-nontes`]: null } };
        return [studentId, { ...studentGrades, [subject.id]: updatedScore }];
      })));
    }

    showToast(`${isObjective ? 'Tujuan pembelajaran' : 'Lingkup materi'} berhasil ${editor.index === null ? 'ditambahkan' : 'diperbarui'}.`);
    setEditor(null);
  };

  const removeObjective = (index: number) => {
    const objective = subject.objectives[index];
    if (!window.confirm('Hapus tujuan pembelajaran ini? Nilai formatif pada TP tersebut juga akan dihapus.')) return;
    addArchive({ kind: 'Tujuan Pembelajaran', title: objective.description, detail: `Mapel ${subject.shortName}`, deletedBy: session?.name ?? '-', role: session ? getRoleLabel(session.role) : '-' });
    setSubjects((current) => current.map((item) => item.id === subject.id ? { ...item, objectives: item.objectives.filter((_, itemIndex) => itemIndex !== index) } : item));
    setGrades((current) => Object.fromEntries(Object.entries(current).map(([studentId, studentGrades]) => {
      const score = studentGrades[subject.id];
      if (!score) return [studentId, studentGrades];
      const formative = { ...score.formative };
      delete formative[objective.id];
      return [studentId, { ...studentGrades, [subject.id]: { ...score, formative } }];
    })));
    showToast('Tujuan pembelajaran telah dihapus.', 'info');
  };

  const removeScope = (index: number) => {
    if (!window.confirm('Hapus lingkup materi ini? Urutan nilai sumatif materi lain akan disesuaikan.')) return;
    addArchive({ kind: 'Lingkup Materi', title: subject.scopes[index], detail: `Mapel ${subject.shortName}`, deletedBy: session?.name ?? '-', role: session ? getRoleLabel(session.role) : '-' });
    setSubjects((current) => current.map((item) => item.id === subject.id ? { ...item, scopes: item.scopes.filter((_, itemIndex) => itemIndex !== index) } : item));
    setGrades((current) => Object.fromEntries(Object.entries(current).map(([studentId, studentGrades]) => {
      const score = studentGrades[subject.id];
      if (!score) return [studentId, studentGrades];
      const summative = Object.fromEntries(Object.entries(score.summative).filter(([key]) => key.startsWith('sas-')));
      subject.scopes.forEach((_, oldIndex) => {
        if (oldIndex === index) return;
        const newIndex = oldIndex > index ? oldIndex : oldIndex + 1;
        summative[`lm${newIndex}-tes`] = score.summative[`lm${oldIndex + 1}-tes`] ?? null;
        summative[`lm${newIndex}-nontes`] = score.summative[`lm${oldIndex + 1}-nontes`] ?? null;
      });
      return [studentId, { ...studentGrades, [subject.id]: { ...score, summative } }];
    })));
    showToast('Lingkup materi telah dihapus dan struktur nilai disesuaikan.', 'info');
  };

  const itemCount = tab === 'objective' ? subject.objectives.length : subject.scopes.length;

  return (
    <div>
      <PageHeader eyebrow="Perencanaan asesmen" title="Tujuan & Lingkup Materi" description="Susun tujuan pembelajaran dan materi sebagai dasar asesmen serta deskripsi rapor." actions={<button className="button button--primary" onClick={() => openEditor(tab)}><Plus size={18} /> {tab === 'objective' ? 'Tambah TP' : 'Tambah Materi'}</button>} />

      <div className="objectives-layout">
        <aside className="card subject-list-card">
          <div className="subject-list-card__header"><span>Mata Pelajaran</span><strong>{visibleSubjects.length}</strong></div>
          <div className="subject-list">{visibleSubjects.map((item) => <button key={item.id} className={item.id === subject.id ? 'active' : ''} onClick={() => setSubjectId(item.id)}><i style={{ background: item.color }} /><div><strong>{item.name}</strong><span>{item.objectives.length} TP • {item.scopes.length} materi</span></div><ArrowRight size={15} /></button>)}</div>
        </aside>

        <section className="card objectives-content">
          <header className="objective-subject-header"><span style={{ backgroundColor: `${subject.color}18`, color: subject.color }}><BookOpenCheck size={25} /></span><div><h2>{subject.name}</h2><p>{subject.teacher}</p></div><div><strong>{subject.objectives.length}</strong><span>TP</span></div><div><strong>{subject.scopes.length}</strong><span>Materi</span></div></header>
          <div className="segmented-tabs objective-tabs"><button className={tab === 'objective' ? 'active' : ''} onClick={() => setTab('objective')}><ListChecks size={17} /> Tujuan Pembelajaran<span>{subject.objectives.length}</span></button><button className={tab === 'scope' ? 'active' : ''} onClick={() => setTab('scope')}><Layers3 size={17} /> Lingkup Materi<span>{subject.scopes.length}</span></button></div>
          <div className="objective-info"><ClipboardPenLine size={18} /><p>{tab === 'objective' ? 'TP menjadi kolom asesmen formatif dan dasar deskripsi capaian tertinggi serta terendah pada rapor.' : `Setiap lingkup materi membentuk asesmen sumatif tes dan non tes. Saat ini terdapat ${getSummativeFields(subject).length} kolom sumatif termasuk STS dan SAS.`}</p></div>

          <div className="objective-list">
            {tab === 'objective' ? subject.objectives.map((objective, index) => (
              <article key={objective.id} className="objective-item"><span className="objective-item__number">TP<strong>{index + 1}</strong></span><div><span>Tujuan Pembelajaran {index + 1}</span><p>{objective.description}</p></div><div className="row-actions"><button onClick={() => openEditor('objective', index)} title="Edit TP"><Pencil size={16} /></button><button className="danger" onClick={() => removeObjective(index)} title="Hapus TP"><Trash2 size={16} /></button></div></article>
            )) : subject.scopes.map((scope, index) => (
              <article key={`${index}-${scope}`} className="objective-item scope-item"><span className="objective-item__number">LM<strong>{index + 1}</strong></span><div><span>Lingkup Materi {index + 1}</span><p>{scope}</p><small>Sumatif: Tes & Non Tes</small></div><div className="row-actions"><button onClick={() => openEditor('scope', index)} title="Edit materi"><Pencil size={16} /></button><button className="danger" onClick={() => removeScope(index)} title="Hapus materi"><Trash2 size={16} /></button></div></article>
            ))}
            {!itemCount && <EmptyState icon={<ListChecks size={28} />} title="Belum ada data" description={`Tambahkan ${tab === 'objective' ? 'tujuan pembelajaran' : 'lingkup materi'} pertama untuk mata pelajaran ini.`} />}
          </div>
          <footer className="objectives-footer"><span><FileText size={16} /> Perubahan langsung diterapkan pada struktur input nilai.</span><button className="text-button" onClick={() => openEditor(tab)}><Plus size={16} /> Tambah {tab === 'objective' ? 'TP' : 'materi'}</button></footer>
        </section>
      </div>

      <Modal open={Boolean(editor)} onClose={() => setEditor(null)} title={`${editor?.index === null ? 'Tambah' : 'Edit'} ${editor?.type === 'objective' ? 'tujuan pembelajaran' : 'lingkup materi'}`} description={subject.name} footer={<><button className="button button--secondary" onClick={() => setEditor(null)}>Batal</button><button className="button button--primary" onClick={saveItem} disabled={!editor?.value.trim()}><Save size={16} /> Simpan</button></>}>
        <label className="form-field"><span>{editor?.type === 'objective' ? 'Rumusan tujuan pembelajaran' : 'Nama lingkup materi'}<i>*</i></span><textarea autoFocus rows={editor?.type === 'objective' ? 5 : 3} value={editor?.value ?? ''} onChange={(event) => setEditor((current) => current ? { ...current, value: event.target.value } : current)} placeholder={editor?.type === 'objective' ? 'Contoh: Peserta didik mampu menganalisis...' : 'Contoh: Bentuk aljabar'} /><small>{editor?.value.length ?? 0} karakter</small></label>
      </Modal>
    </div>
  );
}
