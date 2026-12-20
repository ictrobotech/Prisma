import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ClipboardCheck, ClipboardPenLine, GraduationCap, ListChecks, UsersRound } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { formatScore, getClassSubjectAverage, getFinalGrade, getGradeCompletion } from '../lib/calculations';

export function TeacherDashboard() {
  const { students, subjects, grades, settings } = useApp();
  const { session } = useAuth();
  const navigate = useNavigate();
  const subject = subjects.find((item) => item.id === session?.subjectId) ?? subjects[0];

  const metrics = useMemo(() => {
    const completion = getGradeCompletion(students, [subject], grades);
    const average = getClassSubjectAverage(subject.id, students, grades);
    const rows = students.map((student) => ({
      student,
      finalGrade: getFinalGrade(grades[student.id]?.[subject.id]),
      completion: getGradeCompletion([student], [subject], grades),
    }));
    return { completion, average, rows };
  }, [students, subject, grades]);

  const today = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

  const statCards = [
    { label: 'Peserta Didik', value: students.length, suffix: 'Murid', note: `Kelas ${settings.className}`, icon: UsersRound, tone: 'teal' },
    { label: 'Rata-Rata Mapel', value: formatScore(metrics.average), suffix: '', note: subject.name, icon: GraduationCap, tone: 'blue' },
    { label: 'Kelengkapan Nilai', value: metrics.completion, suffix: '%', note: 'Formatif dan sumatif', icon: ClipboardCheck, tone: 'amber' },
    { label: 'Tujuan & Materi', value: subject.objectives.length, suffix: `TP • ${subject.scopes.length} LM`, note: 'Dasar asesmen mapel', icon: ListChecks, tone: 'purple' },
  ];

  return (
    <div className="dashboard-page">
      <section className="welcome-banner">
        <div className="welcome-banner__pattern" />
        <div className="welcome-banner__content">
          <span className="welcome-banner__date">{today}</span>
          <h1>Selamat Datang, {session?.name ?? 'Guru Mapel'}!</h1>
          <p>Ringkasan nilai {subject.name} untuk kelas {settings.className}.</p>
          <div className="welcome-banner__actions">
            <button className="button button--light" onClick={() => navigate('/nilai')}><ClipboardPenLine size={18} /> Lanjutkan Input Nilai <ArrowRight size={17} /></button>
            <button className="button button--ghost-light" onClick={() => navigate('/tujuan-pembelajaran')}>Tujuan & Materi</button>
          </div>
        </div>
        <div className="welcome-banner__period">
          <div className="period-ring" style={{ '--progress': `${metrics.completion * 3.6}deg` } as CSSProperties}>
            <div><strong>{metrics.completion}%</strong><span>Terisi</span></div>
          </div>
          <div><span>Mata pelajaran</span><strong>{subject.shortName}</strong><small>Semester {settings.semester}</small></div>
        </div>
      </section>

      <section className="stats-grid">
        {statCards.map((stat) => (
          <article className="stat-card" key={stat.label}>
            <div className={`stat-card__icon stat-card__icon--${stat.tone}`}><stat.icon size={22} /></div>
            <div className="stat-card__body"><span>{stat.label}</span><div><strong>{stat.value}</strong><small>{stat.suffix}</small></div><p>{stat.note}</p></div>
          </article>
        ))}
      </section>

      <section className="card">
        <header className="card__header"><div><h2>Nilai Murid</h2><p>Nilai akhir dan kelengkapan {subject.shortName} setiap murid</p></div></header>
        <div className="table-scroll">
          <table className="data-table teacher-grade-table">
            <thead><tr><th>No</th><th>Nama Murid</th><th>NISN</th><th>Nilai Akhir</th><th>Status</th></tr></thead>
            <tbody>
              {metrics.rows.map((row, index) => (
                <tr key={row.student.id}>
                  <td>{index + 1}</td>
                  <td><strong>{row.student.name}</strong></td>
                  <td>{row.student.nisn}</td>
                  <td>{formatScore(row.finalGrade)}</td>
                  <td><span className={`status-pill ${row.completion === 100 ? 'status-pill--active' : ''}`}>{row.completion === 100 ? 'Lengkap' : `${row.completion}% terisi`}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
