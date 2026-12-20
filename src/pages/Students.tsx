import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Download,
  Eye,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { formatScore, getStudentAverage } from '../lib/calculations';
import { getRoleLabel } from '../lib/access';
import { Avatar, EmptyState, Modal, PageHeader } from '../components/UI';
import { downloadExcel } from '../lib/download';
import { getSummativeFields } from '../lib/assessments';
import type { Student } from '../types';

const emptyStudent = (): Student => ({
  id: '', nis: '', nisn: '', name: '', gender: 'L', birthPlace: '', birthDate: '', religion: 'Islam',
  previousSchool: '', address: '', fatherName: '', motherName: '', fatherJob: '', motherJob: '', parentPhone: '',
  attendance: { sick: 0, permission: 0, absent: 0 },
});

function TextField({ label, value, onChange, required = false, placeholder = '', type = 'text' }: {
  label: string; value: string; onChange: (value: string) => void; required?: boolean; placeholder?: string; type?: string;
}) {
  return <label className="form-field"><span>{label}{required && <i>*</i>}</span><input type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} placeholder={placeholder} /></label>;
}

export function Students() {
  const {
    students, setStudents, subjects, grades, setGrades, setCoGrades, setExtraGrades, setExtraNotes, setReportInfo, showToast, addArchive,
  } = useApp();
  const { session } = useAuth();
  const isSubjectTeacher = session?.role === 'guru';
  const isWali = session?.role === 'wali';
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [gender, setGender] = useState('Semua');
  const [formOpen, setFormOpen] = useState(() => searchParams.get('baru') === 'true');
  const [form, setForm] = useState<Student>(emptyStudent);
  const [formError, setFormError] = useState('');
  const [detail, setDetail] = useState<Student | null>(() => students.find((student) => student.id === searchParams.get('siswa')) ?? null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  const filteredStudents = useMemo(() => students.filter((student) => {
    const matchesQuery = `${student.name} ${student.nis} ${student.nisn}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (gender === 'Semua' || student.gender === gender);
  }), [students, query, gender]);

  const openAdd = () => {
    setForm(emptyStudent());
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (student: Student) => {
    setForm({ ...student, attendance: { ...student.attendance } });
    setFormError('');
    setFormOpen(true);
  };

  const saveStudent = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.nis.trim() || !form.nisn.trim()) {
      setFormError('Nama, NIS, dan NISN wajib diisi.');
      return;
    }
    if (!/^\d{10}$/.test(form.nisn)) {
      setFormError('NISN harus terdiri dari 10 digit angka.');
      return;
    }
    if (students.some((student) => student.id !== form.id && (student.nis === form.nis || student.nisn === form.nisn))) {
      setFormError('NIS atau NISN sudah digunakan oleh murid lain.');
      return;
    }

    const isEditing = Boolean(form.id);
    const savedStudent = { ...form, id: form.id || `student-${Date.now()}` };
    setStudents((current) => isEditing ? current.map((student) => student.id === form.id ? savedStudent : student) : [...current, savedStudent]);

    if (!isEditing) {
      setGrades((current) => ({
        ...current,
        [savedStudent.id]: Object.fromEntries(subjects.map((subject) => [subject.id, {
          formative: Object.fromEntries(subject.objectives.map((objective) => [objective.id, null])),
          summative: Object.fromEntries(getSummativeFields(subject).map((field) => [field.key, null])),
        }])),
      }));
      setReportInfo((current) => ({ ...current, [savedStudent.id]: { bkNote: '', decision: 'Belum ditetapkan' } }));
    }

    setFormOpen(false);
    setDetail(null);
    showToast(`Data ${savedStudent.name} berhasil ${isEditing ? 'diperbarui' : 'ditambahkan'}.`);
  };

  const removeStudent = () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    const average = getStudentAverage(id, subjects, grades);
    addArchive({ kind: 'Data Murid', title: deleteTarget.name, detail: `NIS ${deleteTarget.nis} • Rata-rata ${formatScore(average)}`, deletedBy: session?.name ?? '-', role: session ? getRoleLabel(session.role) : '-' });
    setStudents((current) => current.filter((student) => student.id !== id));
    const removeEntry = <T,>(book: Record<string, T>) => {
      const next = { ...book };
      delete next[id];
      return next;
    };
    setGrades((current) => removeEntry(current));
    setCoGrades((current) => removeEntry(current));
    setExtraGrades((current) => removeEntry(current));
    setExtraNotes((current) => removeEntry(current));
    setReportInfo((current) => removeEntry(current));
    setDeleteTarget(null);
    setDetail(null);
    showToast(`Data ${deleteTarget.name} telah dihapus.`, 'info');
  };

  const exportStudents = () => {
    downloadExcel(`data-siswa-${new Date().toISOString().slice(0, 10)}.xlsx`, [
      ['No', 'NIS', 'NISN', 'Nama Peserta Didik', 'L/P', 'Tempat Lahir', 'Tanggal Lahir', 'Agama', 'Pendidikan Sebelumnya', 'Alamat', 'Nama Ayah', 'Nama Ibu', 'Pekerjaan Ayah', 'Pekerjaan Ibu', 'No. Telepon Ortu / Wali', 'Sakit', 'Izin', 'Tanpa Keterangan'],
      ...filteredStudents.map((student, index) => [index + 1, student.nis, student.nisn, student.name, student.gender, student.birthPlace, student.birthDate, student.religion, student.previousSchool, student.address, student.fatherName, student.motherName, student.fatherJob, student.motherJob, student.parentPhone, student.attendance.sick, student.attendance.permission, student.attendance.absent]),
    ], 'Data Murid');
    showToast('Data murid berhasil diekspor ke Excel.');
  };

  const formatDate = (date: string) => date ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${date}T00:00:00`)) : '—';
  const maleCount = students.filter((student) => student.gender === 'L').length;
  const totalAbsence = students.reduce((sum, student) => sum + student.attendance.sick + student.attendance.permission + student.attendance.absent, 0);

  return (
    <div>
      <PageHeader eyebrow="Basis data peserta didik" title="Data Murid" description="Kelola identitas, data orang tua, dan kehadiran peserta didik dalam satu tempat." actions={<>{!isWali && <button className="button button--secondary" onClick={exportStudents}><Download size={17} /> Ekspor Excel</button>}{!isSubjectTeacher && <button className="button button--primary" onClick={openAdd}><Plus size={18} /> Tambah Murid</button>}</>} />

      <section className="mini-stats-grid">
        <div><span className="mini-stat-icon mini-stat-icon--teal"><UsersRound size={20} /></span><p>Total Murid<strong>{students.length}</strong></p></div>
        <div><span className="mini-stat-icon mini-stat-icon--blue"><UserRound size={20} /></span><p>Laki-Laki<strong>{maleCount}</strong></p></div>
        <div><span className="mini-stat-icon mini-stat-icon--purple"><UserRound size={20} /></span><p>Perempuan<strong>{students.length - maleCount}</strong></p></div>
        <div><span className="mini-stat-icon mini-stat-icon--amber"><FileText size={20} /></span><p>Total Ketidakhadiran<strong>{totalAbsence} Hari</strong></p></div>
      </section>

      <section className="card table-card">
        <div className="table-toolbar">
          <div className="table-search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama, NIS, atau NISN..." /></div>
          <div className="table-toolbar__right">
            <select value={gender} onChange={(event) => setGender(event.target.value)} aria-label="Filter jenis kelamin"><option>Semua</option><option value="L">Laki-Laki</option><option value="P">Perempuan</option></select>
            <span>{filteredStudents.length} Dari {students.length} Murid</span>
          </div>
        </div>
        {filteredStudents.length ? (
          <div className="table-scroll">
            <table className="data-table students-table">
              <thead><tr><th>No</th><th>Peserta Didik</th><th>NIS / NISN</th><th>L/P</th><th>Tempat, Tanggal Lahir</th><th>Orang Tua / Wali</th><th>Kehadiran (S/I/A)</th><th>Aksi</th></tr></thead>
              <tbody>{filteredStudents.map((student, index) => (
                <tr key={student.id}>
                  <td className="muted">{index + 1}</td>
                  <td><button className="student-cell" onClick={() => setDetail(student)}><div><strong>{student.name}</strong><span>{student.religion} • {student.previousSchool}</span></div></button></td>
                  <td><strong className="table-code">{student.nis}</strong><span className="table-subtext">{student.nisn}</span></td>
                  <td><span className={`gender-badge gender-badge--${student.gender.toLowerCase()}`}>{student.gender}</span></td>
                  <td><span>{student.birthPlace}</span><span className="table-subtext">{formatDate(student.birthDate)}</span></td>
                  <td><span>{student.fatherName}</span><span className="table-subtext">{student.motherName}</span></td>
                  <td><div className="attendance-badges"><span title="Sakit">S {student.attendance.sick}</span><span title="Izin">I {student.attendance.permission}</span><span title="Tanpa Keterangan">A {student.attendance.absent}</span></div></td>
                  <td><div className="row-actions"><button onClick={() => setDetail(student)} title="Lihat detail"><Eye size={17} /></button>{!isSubjectTeacher && <><button onClick={() => openEdit(student)} title="Edit Murid"><Pencil size={16} /></button><button className="danger" onClick={() => setDeleteTarget(student)} title="Hapus Murid"><Trash2 size={16} /></button></>}</div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <EmptyState icon={<Search size={28} />} title="Murid Tidak Ditemukan" description="Coba gunakan kata kunci lain atau ubah filter jenis kelamin." />}
        <footer className="table-footer"><span>Data tersimpan otomatis di browser ini.</span><strong>Menampilkan {filteredStudents.length} Data</strong></footer>
      </section>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={form.id ? 'Edit Data Murid' : 'Tambah Murid Baru'} description="Lengkapi data sesuai dokumen resmi peserta didik." wide footer={<div className="student-modal-actions"><button className="button button--secondary" onClick={() => setFormOpen(false)}>Batal</button><button className="button button--primary" type="submit" form="student-form">{form.id ? 'Simpan Perubahan' : 'Tambah Murid'}</button></div>}>
        <form id="student-form" onSubmit={saveStudent} className="student-form">
          {formError && <div className="form-error">{formError}</div>}
          <fieldset><legend>Identitas Peserta Didik</legend><div className="form-grid form-grid--3">
            <TextField label="Nama Lengkap" value={form.name} onChange={(value) => setForm({ ...form, name: value })} required placeholder="Nama sesuai dokumen resmi" />
            <TextField label="NIS" value={form.nis} onChange={(value) => setForm({ ...form, nis: value })} required placeholder="Contoh: 2627013" />
            <TextField label="NISN" value={form.nisn} onChange={(value) => setForm({ ...form, nisn: value.replace(/\D/g, '').slice(0, 10) })} required placeholder="10 digit angka" />
            <label className="form-field"><span>Jenis Kelamin<i>*</i></span><select value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value as 'L' | 'P' })}><option value="L">Laki-Laki</option><option value="P">Perempuan</option></select></label>
            <TextField label="Tempat Lahir" value={form.birthPlace} onChange={(value) => setForm({ ...form, birthPlace: value })} />
            <TextField label="Tanggal Lahir" type="date" value={form.birthDate} onChange={(value) => setForm({ ...form, birthDate: value })} />
            <label className="form-field"><span>Agama</span><select value={form.religion} onChange={(event) => setForm({ ...form, religion: event.target.value })}><option>Islam</option><option>Kristen</option><option>Katolik</option><option>Hindu</option><option>Buddha</option><option>Konghucu</option></select></label>
            <TextField label="Pendidikan Sebelumnya" value={form.previousSchool} onChange={(value) => setForm({ ...form, previousSchool: value })} />
            <TextField label="No. Telepon Ortu / Wali" value={form.parentPhone} onChange={(value) => setForm({ ...form, parentPhone: value })} />
          </div><label className="form-field"><span>Alamat Peserta Didik</span><textarea rows={2} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></label></fieldset>
          <fieldset><legend>Orang Tua / Wali</legend><div className="form-grid form-grid--2">
            <TextField label="Nama Ayah" value={form.fatherName} onChange={(value) => setForm({ ...form, fatherName: value })} />
            <TextField label="Nama Ibu" value={form.motherName} onChange={(value) => setForm({ ...form, motherName: value })} />
            <TextField label="Pekerjaan Ayah" value={form.fatherJob} onChange={(value) => setForm({ ...form, fatherJob: value })} />
            <TextField label="Pekerjaan Ibu" value={form.motherJob} onChange={(value) => setForm({ ...form, motherJob: value })} />
          </div></fieldset>
          <fieldset><legend>Ketidakhadiran Semester Ini</legend><div className="form-grid form-grid--3">
            {([['sick', 'Sakit'], ['permission', 'Izin'], ['absent', 'Tanpa Keterangan']] as const).map(([key, label]) => <label className="form-field" key={key}><span>{label} (Hari)</span><input type="number" min="0" max="365" value={form.attendance[key]} onChange={(event) => setForm({ ...form, attendance: { ...form.attendance, [key]: Math.max(0, Number(event.target.value)) } })} /></label>)}
          </div></fieldset>
        </form>
      </Modal>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title="Profil Peserta Didik" description="Data lengkap dan ringkasan kehadiran." wide footer={isSubjectTeacher ? undefined : <div className="student-modal-actions"><button className="button button--secondary" onClick={() => { if (detail) { const current = detail; setDetail(null); openEdit(current); } }}><Pencil size={16} /> Edit Data</button><button className="button button--primary" onClick={() => detail && navigate(`/rapor?siswa=${detail.id}`)}><FileText size={17} /> Lihat Rapor</button></div>}>
        {detail && <div className="student-profile">
          <div className="student-profile__hero"><Avatar name={detail.name} size="large" /><div><h3>{detail.name}</h3><p>NIS {detail.nis} • NISN {detail.nisn}</p><span>{detail.gender === 'L' ? 'Laki-Laki' : 'Perempuan'} • {detail.religion}</span></div></div>
          <div className="profile-section"><h4>Identitas Pribadi</h4><dl><div><dt>Tempat, Tanggal Lahir</dt><dd>{detail.birthPlace}, {formatDate(detail.birthDate)}</dd></div><div><dt>Pendidikan Sebelumnya</dt><dd>{detail.previousSchool || '—'}</dd></div><div className="full"><dt>Alamat</dt><dd>{detail.address || '—'}</dd></div></dl></div>
          <div className="profile-section"><h4>Data Orang Tua / Wali</h4><dl><div><dt>Ayah</dt><dd>{detail.fatherName || '—'}<small>{detail.fatherJob}</small></dd></div><div><dt>Ibu</dt><dd>{detail.motherName || '—'}<small>{detail.motherJob}</small></dd></div><div><dt>No. Telepon Ortu / Wali</dt><dd>{detail.parentPhone || '—'}</dd></div></dl></div>
          <div className="profile-attendance"><div><span>Sakit</span><strong>{detail.attendance.sick} Hari</strong></div><div><span>Izin</span><strong>{detail.attendance.permission} Hari</strong></div><div><span>Tanpa Keterangan</span><strong>{detail.attendance.absent} Hari</strong></div></div>
        </div>}
      </Modal>

      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Hapus Data Murid?" description="Tindakan ini juga menghapus seluruh nilai dan penilaian terkait." footer={<><button className="button button--secondary" onClick={() => setDeleteTarget(null)}>Batal</button><button className="button button--danger" onClick={removeStudent}><Trash2 size={16} /> Hapus Permanen</button></>}>
        <p className="confirm-text"><strong>{deleteTarget?.name}</strong> akan dihapus dari daftar kelas. Data yang sudah dihapus tidak dapat dikembalikan.</p>
      </Modal>
    </div>
  );
}
