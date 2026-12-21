import { formatScore, getClassSubjectAverage, getFinalGrade, getFormativeAverage, getStudentAverage, getSummativeAverage } from '../lib/calculations';
import type { RankedStudent } from '../lib/calculations';
import { getAssessedExtras, getClassTotalAverage, getCompetencyParts, getReportInfo, getSummativeColumns } from '../lib/rapor';
import type { RaporData } from '../lib/rapor';
import type { Student } from '../types';

export function RaporDocument({ data, student, rankMap }: { data: RaporData; student: Student; rankMap: Map<string, RankedStudent> }) {
  const { settings, subjects, grades, coActivities, coGrades } = data;
  const rank = rankMap.get(student.id);
  const studentAverage = getStudentAverage(student.id, subjects, grades);
  const report = getReportInfo(data, student.id);
  const assessedExtras = getAssessedExtras(data, student.id);
  const summativeColumns = getSummativeColumns(subjects);
  const summativeGroups = summativeColumns.filter((_, index) => index % 2 === 0);
  const showDecision = settings.semester === 'Genap';

  return (
    <article className="report-paper rapor-doc">
      <header className="report-paper__title"><h1>LAPORAN HASIL BELAJAR PESERTA DIDIK</h1><h2>(RAPOR)</h2></header>
      <section className="report-identity"><div><p><span>Nama Peserta Didik</span><strong>: {student.name}</strong></p><p><span>NISN</span><strong>: {student.nisn}</strong></p><p><span>Sekolah</span><strong>: {settings.schoolName}</strong></p><p><span>Alamat</span><strong>: {settings.address}</strong></p></div><div><p><span>Kelas</span><strong>: {settings.className}</strong></p><p><span>Fase</span><strong>: {settings.phase}</strong></p><p><span>Semester</span><strong>: {settings.semester}</strong></p><p><span>Tahun Pelajaran</span><strong>: {settings.academicYear}</strong></p></div></section>

      <section className="report-section"><h3>I. TUJUAN PEMBELAJARAN</h3><table className="report-table report-tp"><thead><tr><th>No</th><th>Muatan Pelajaran</th><th>Tujuan Pembelajaran</th><th>Nilai Formatif</th></tr></thead><tbody>{subjects.map((subject, index) => subject.objectives.map((objective, objectiveIndex) => (
        <tr key={`${subject.id}-${objective.id}`}>{objectiveIndex === 0 && <><td rowSpan={subject.objectives.length}>{index + 1}</td><td rowSpan={subject.objectives.length}><strong>{subject.name}</strong></td></>}<td>{objective.description}</td><td className="report-score">{formatScore(grades[student.id]?.[subject.id]?.formative[objective.id])}</td></tr>
      )))}</tbody></table></section>

      <section className="report-section"><h3>II. PENILAIAN INTRAKURIKULER</h3>
        <table className="report-table report-subjects report-intra"><thead><tr><th>No</th><th>Muatan Pelajaran</th><th>Formatif</th><th>Sumatif</th><th>Nilai Akhir</th><th>Capaian Kompetensi</th></tr></thead><tbody>{subjects.map((subject, index) => {
          const score = grades[student.id]?.[subject.id];
          return <tr key={subject.id}><td>{index + 1}</td><td><strong>{subject.name}</strong></td><td className="report-score">{formatScore(getFormativeAverage(score))}</td><td className="report-score">{formatScore(getSummativeAverage(score))}</td><td className="report-score">{formatScore(getFinalGrade(score))}</td><td>{getCompetencyParts(student, subject, score).map((line) => <p key={line}>{line}</p>)}</td></tr>;
        })}</tbody></table>
        <h4 className="report-subhead">Rincian Penilaian Sumatif</h4>
        <div className="report-sumatif-wrap"><table className="report-table report-sumatif"><thead><tr><th rowSpan={2}>No</th><th rowSpan={2}>Muatan Pelajaran</th>{summativeGroups.map((column) => <th key={column.label} colSpan={2}>{column.label}</th>)}<th rowSpan={2}>Rata-rata</th></tr><tr>{summativeColumns.map((column) => <th key={column.key}>{column.kind}</th>)}</tr></thead><tbody>{subjects.map((subject, index) => {
          const score = grades[student.id]?.[subject.id];
          return <tr key={subject.id}><td>{index + 1}</td><td>{subject.name}</td>{summativeColumns.map((column) => <td key={column.key}>{formatScore(score?.summative[column.key])}</td>)}<td className="report-score">{formatScore(getSummativeAverage(score))}</td></tr>;
        })}</tbody></table></div>
      </section>

      <section className="report-section"><h3>III. PENILAIAN EKSTRAKURIKULER</h3><table className="report-table report-extra"><thead><tr><th>No</th><th>Ekstrakurikuler</th><th>Predikat</th><th>Keterangan</th></tr></thead><tbody>{assessedExtras.length ? assessedExtras.map((activity, index) => <tr key={activity.id}><td>{index + 1}</td><td><strong>{activity.name}</strong></td><td>{data.extraGrades[student.id]?.[activity.id]}</td><td>{data.extraNotes[student.id]?.[activity.id]}</td></tr>) : <tr><td colSpan={4}>Belum ada penilaian ekstrakurikuler.</td></tr>}</tbody></table></section>

      <section className="report-section"><h3>IV. PENILAIAN KOKURIKULER</h3><div className="report-co-list">{coActivities.map((activity) => {
        const level = coGrades[student.id]?.[activity.id];
        return <div key={activity.id}><h4>{activity.title}{level ? ` — ${level}` : ''}</h4><p>{level ? activity.descriptions[level] : 'Belum ada deskripsi capaian.'}</p></div>;
      })}</div></section>

      <section className="report-section report-bk"><h3>V. DESKRIPSI WALI KELAS / BK</h3><div className="report-note">{report.bkNote || 'Tidak ada catatan.'}</div></section>

      <section className="report-section report-attendance"><h3>VI. KEHADIRAN</h3><table className="report-table"><tbody><tr><td>1</td><td>Sakit</td><td>{student.attendance.sick}</td><td>hari</td></tr><tr><td>2</td><td>Izin</td><td>{student.attendance.permission}</td><td>hari</td></tr><tr><td>3</td><td>Tanpa Keterangan</td><td>{student.attendance.absent}</td><td>hari</td></tr></tbody></table></section>

      <section className="report-section report-rekap"><h3>VII. REKAPAN NILAI</h3><table className="report-table report-rekap-table"><thead><tr><th>Jumlah Nilai Akhir</th><th>Rata-rata</th><th>Capaian Kelas</th></tr></thead><tbody><tr><td className="report-score">{formatScore(rank?.total)}</td><td className="report-score">{formatScore(studentAverage)}</td><td className="report-score">{rank?.rank ?? '—'}</td></tr></tbody></table></section>

      {showDecision && <section className="report-section report-decision"><h3>KEPUTUSAN :</h3><div className="report-decision__body"><p>Berdasarkan pencapaian kompetensi pada semester ke-1 dan ke-2, peserta didik ditetapkan :</p><div className="report-decision__options"><p className={report.decision === 'Naik ke Kelas' ? 'selected' : ''}><span>NAIK KE KELAS</span><span>:</span><strong>{report.decision === 'Naik ke Kelas' ? 'Ya' : '-'}</strong></p><p className={report.decision === 'Tinggal Kelas' ? 'selected' : ''}><span>TINGGAL KELAS</span><span>:</span><strong>{report.decision === 'Tinggal Kelas' ? 'Ya' : '-'}</strong></p></div></div></section>}

      <footer className="report-signatures"><p className="report-date">{settings.reportPlaceDate}</p><div className="report-signatures__row"><div><p>Orang Tua,</p><span>……………………………………</span></div><div><p>Wali Kelas</p><strong>{settings.homeroomTeacher}</strong><span>NIP. {settings.homeroomNip}</span></div></div><div className="report-headmaster"><p>Mengetahui,<br />Kepala Sekolah</p><strong>{settings.headmaster}</strong><span>NIP. {settings.headmasterNip}</span></div></footer>
    </article>
  );
}

export function RekapDocument({ data, rankMap }: { data: RaporData; rankMap: Map<string, RankedStudent> }) {
  const { settings, subjects, grades, students } = data;

  return (
    <section className="card recap-card rapor-doc">
      <header className="recap-print-header"><h1>REKAP NILAI AKHIR SISWA</h1><h2>{settings.schoolName}</h2><div className="recap-print-meta"><div><p><span>Fase</span><span>:</span><strong>{settings.phase}</strong></p><p><span>Kelas</span><span>:</span><strong>{settings.className}</strong></p></div><div><p><span>Semester</span><span>:</span><strong>{settings.semester}</strong></p><p><span>Tahun Pelajaran</span><span>:</span><strong>{settings.academicYear}</strong></p></div></div></header>
      <div className="table-scroll"><table className="data-table recap-table"><thead><tr><th>No</th><th>Nama Murid</th>{subjects.map((subject) => <th key={subject.id} title={subject.name}>{subject.shortName}</th>)}<th>Jumlah</th><th>Capaian Kelas</th></tr></thead><tbody>{students.map((student, index) => {
        const row = rankMap.get(student.id);
        return <tr key={student.id}><td>{index + 1}</td><td>{student.name}</td>{subjects.map((subject) => <td key={subject.id}>{formatScore(getFinalGrade(grades[student.id]?.[subject.id]))}</td>)}<td><strong>{formatScore(row?.total)}</strong></td><td><span className={`rank-badge ${(row?.rank ?? 99) <= 3 ? 'rank-badge--top' : ''}`}>{row?.rank ?? '—'}</span></td></tr>;
      })}</tbody><tfoot><tr><td colSpan={2}>RATA-RATA</td>{subjects.map((subject) => <td key={subject.id}>{formatScore(getClassSubjectAverage(subject.id, students, grades))}</td>)}<td>{formatScore(getClassTotalAverage(rankMap))}</td><td>—</td></tr></tfoot></table></div>
      <div className="recap-signatures"><div><p><span className="recap-signatures__acknowledgement">Mengetahui,</span><br /><span className="recap-signatures__role">Kepala Sekolah</span></p><strong>{settings.headmaster}</strong><span>NIP. {settings.headmasterNip}</span></div><div><p><span className="recap-signatures__date">{settings.reportPlaceDate}</span><br /><span className="recap-signatures__role">Wali Kelas {settings.className}</span></p><strong>{settings.homeroomTeacher}</strong><span>NIP. {settings.homeroomNip}</span></div></div>
    </section>
  );
}
