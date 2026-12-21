import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Check, Download, FileCheck2, FileText, Printer, Trophy } from 'lucide-react';
import { extraActivities, useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { ReportCover } from '../components/ReportCover';
import { RaporDocument } from '../components/RaporDocument';
import { Avatar, PageHeader } from '../components/UI';
import { average, formatScore, getClassRanking, getClassSubjectAverage, getFinalGrade, getFormativeAverage, getStudentAverage, getSummativeAverage } from '../lib/calculations';
import { downloadExcel } from '../lib/download';
import type { RaporData } from '../lib/rapor';

export function Reports() {
  const { students, subjects, grades, settings, coGrades, extraGrades, extraNotes, reportInfo, setReportInfo, showToast, coActivities } = useApp();
  const { session } = useAuth();
  const isSubjectTeacher = session?.role === 'guru';
  const visibleSubjects = isSubjectTeacher ? subjects.filter((subject) => subject.id === session?.subjectId) : subjects;
  const teacherSubjectId = visibleSubjects[0]?.id ?? '';
  const formativeAverage = average(students.map((student) => getFormativeAverage(grades[student.id]?.[teacherSubjectId])));
  const summativeAverage = average(students.map((student) => getSummativeAverage(grades[student.id]?.[teacherSubjectId])));
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const activeTab = isSubjectTeacher ? 'rekap' : requestedTab === 'cover' || requestedTab === 'rekap' ? requestedTab : 'rapor';
  const selectedStudent = students.find((student) => student.id === searchParams.get('siswa')) ?? students[0];
  const ranking = useMemo(() => getClassRanking(students, subjects, grades), [students, subjects, grades]);
  const rankMap = useMemo(() => new Map(ranking.map((row) => [row.studentId, row])), [ranking]);
  const raporData: RaporData = { students, subjects, grades, settings, coActivities, coGrades, extraGrades, extraNotes, reportInfo };

  if (!selectedStudent) return null;
  const selectedRank = rankMap.get(selectedStudent.id);
  const selectedAverage = getStudentAverage(selectedStudent.id, subjects, grades);
  const selectedReport = reportInfo[selectedStudent.id] ?? { bkNote: '', decision: 'Belum ditetapkan' as const };
  const assessedExtras = extraActivities.filter((activity) => extraGrades[selectedStudent.id]?.[activity.id]);
  const showDecision = settings.semester === 'Genap';

  const changeTab = (tab: 'cover' | 'rapor' | 'rekap') => {
    if (tab === 'rekap') setSearchParams({ tab });
    else if (tab === 'cover') setSearchParams({ tab, siswa: selectedStudent.id });
    else setSearchParams({ siswa: selectedStudent.id });
  };

  const changeStudent = (studentId: string) => {
    setSearchParams(activeTab === 'cover' ? { tab: 'cover', siswa: studentId } : { siswa: studentId });
  };

  const exportRecap = () => {
    downloadExcel(`rekap-nilai-${settings.className.replaceAll(' ', '-')}.xlsx`, [
      ['No', 'Nama Murid', ...(isSubjectTeacher ? ['Rata-rata Formatif', 'Rata-rata Sumatif'] : []), ...visibleSubjects.map((subject) => (isSubjectTeacher ? 'Nilai Akhir' : subject.name)), ...(isSubjectTeacher ? [] : ['Jumlah', 'Capaian Kelas'])],
      ...students.map((student, index) => {
        const row = rankMap.get(student.id);
        return [index + 1, student.name, ...(isSubjectTeacher ? [getFormativeAverage(grades[student.id]?.[teacherSubjectId]), getSummativeAverage(grades[student.id]?.[teacherSubjectId])] : []), ...visibleSubjects.map((subject) => getFinalGrade(grades[student.id]?.[subject.id])), ...(isSubjectTeacher ? [] : [row?.total, row?.rank])];
      }),
      ['', 'RATA-RATA', ...(isSubjectTeacher ? [formativeAverage, summativeAverage] : []), ...visibleSubjects.map((subject) => getClassSubjectAverage(subject.id, students, grades)), ...(isSubjectTeacher ? [] : [average(ranking.map((row) => row.total).filter((total) => total > 0)), ''])],
    ], 'Rekap Nilai');
    showToast('Rekap nilai kelas berhasil diekspor.');
  };

  return (
    <div className="reports-page">
      <PageHeader eyebrow="Dokumen hasil belajar" title={isSubjectTeacher ? 'Rekap Nilai' : 'Rapor & Rekap Nilai'} description={isSubjectTeacher ? 'Tinjau rekap nilai mapel yang diampu sebelum dicetak.' : 'Tinjau dokumen rapor per siswa atau rekap capaian seluruh kelas sebelum dicetak.'} actions={<>{activeTab === 'rekap' && <button className="button button--secondary" onClick={exportRecap}><Download size={17} /> Ekspor Excel</button>}<button className="button button--primary" onClick={() => window.print()}><Printer size={17} /> Cetak / Simpan PDF</button></>} />

      <section className="report-toolbar card">
        <div className="segmented-tabs report-tabs">{!isSubjectTeacher && <><button className={activeTab === 'cover' ? 'active' : ''} onClick={() => changeTab('cover')}><BookOpen size={17} /> Cover Rapor</button><button className={activeTab === 'rapor' ? 'active' : ''} onClick={() => changeTab('rapor')}><FileText size={17} /> Rapor Murid</button></>}<button className={activeTab === 'rekap' ? 'active' : ''} onClick={() => changeTab('rekap')}><FileCheck2 size={17} /> Rekap Nilai</button></div>
        {activeTab !== 'rekap' ? <label className="report-student-select"><span>Pilih Peserta</span><select value={selectedStudent.id} onChange={(event) => changeStudent(event.target.value)}>{students.map((student) => <option key={student.id} value={student.id}>{student.name} — {student.nisn}</option>)}</select></label> : <div className="report-toolbar__meta"><span>Kelas<strong>{settings.className}</strong></span><span>Semester<strong>{settings.semester}</strong></span><span>Tahun<strong>{settings.academicYear}</strong></span></div>}
      </section>

      {activeTab === 'cover' ? (
        <ReportCover student={selectedStudent} settings={settings} />
      ) : activeTab === 'rapor' ? (
        <div className="report-layout">
          <div className="paper-wrap">
            <RaporDocument data={raporData} student={selectedStudent} rankMap={rankMap} />
          </div>

          <aside className="report-sidebar">
            <section className="card report-student-card"><Avatar name={selectedStudent.name} size="large" /><h2>{selectedStudent.name}</h2><p>NISN {selectedStudent.nisn}</p><div><span><small>Rata-Rata</small><strong>{formatScore(selectedAverage)}</strong></span><span><small>Capaian Kelas</small><strong>#{selectedRank?.rank ?? '—'}</strong></span></div></section>
            <section className="card report-editor"><header><h2>Data Pendukung</h2><span>Tersimpan Otomatis</span></header><label className="form-field"><span>Catatan Wali Kelas / BK</span><textarea rows={6} value={selectedReport.bkNote} onChange={(event) => setReportInfo((current) => ({ ...current, [selectedStudent.id]: { ...selectedReport, bkNote: event.target.value } }))} placeholder="Tuliskan catatan perkembangan siswa..." /></label>{showDecision && <label className="form-field"><span>Keputusan Akhir Tahun Ajaran</span><select value={selectedReport.decision} onChange={(event) => setReportInfo((current) => ({ ...current, [selectedStudent.id]: { ...selectedReport, decision: event.target.value as typeof selectedReport.decision } }))}><option>Belum ditetapkan</option><option>Naik ke Kelas</option><option>Tinggal Kelas</option></select></label>}</section>
            <section className="card report-summary"><div><FileCheck2 size={20} /><p><strong>Siap Untuk Ditinjau</strong><span>Periksa kembali nilai dan narasi sebelum mencetak.</span></p></div><ul><li><Check size={14} /> {subjects.length} Mata Pelajaran</li><li><Check size={14} /> {assessedExtras.length} Ekstrakurikuler</li><li><Check size={14} /> {coActivities.filter((activity) => coGrades[selectedStudent.id]?.[activity.id]).length} Kegiatan Kokurikuler</li></ul></section>
          </aside>
        </div>
      ) : (
        <section className="card table-card recap-card print-area">
          <header className="recap-header"><div><span>REKAP NILAI AKHIR SISWA</span><h2>{settings.schoolName}</h2><p>Fase {settings.phase} • Kelas {settings.className} • Semester {settings.semester} • Tahun Pelajaran {settings.academicYear}</p></div>{!isSubjectTeacher && <span className="status-pill status-pill--active"><Trophy size={14} /> Peringkat Otomatis</span>}</header>
          <header className="recap-print-header"><h1>REKAP NILAI AKHIR SISWA</h1><h2>{settings.schoolName}</h2><div className="recap-print-meta"><div><p><span>Fase</span><span>:</span><strong>{settings.phase}</strong></p><p><span>Kelas</span><span>:</span><strong>{settings.className}</strong></p></div><div><p><span>Semester</span><span>:</span><strong>{settings.semester}</strong></p><p><span>Tahun Pelajaran</span><span>:</span><strong>{settings.academicYear}</strong></p></div></div></header>
          <div className="table-scroll"><table className={`data-table recap-table${isSubjectTeacher ? ' recap-table--teacher' : ''}`}><thead><tr><th>No</th><th>Nama Murid</th>{isSubjectTeacher && <><th>Rata-rata Formatif</th><th>Rata-rata Sumatif</th></>}{visibleSubjects.map((subject) => <th key={subject.id} title={subject.name}>{isSubjectTeacher ? 'Nilai Akhir' : subject.shortName}</th>)}{!isSubjectTeacher && <><th>Jumlah</th><th>Capaian Kelas</th></>}</tr></thead><tbody>{students.map((student, index) => {
            const row = rankMap.get(student.id);
            return <tr key={student.id}><td>{index + 1}</td><td>{isSubjectTeacher ? student.name : <button onClick={() => setSearchParams({ siswa: student.id })}>{student.name}</button>}</td>{isSubjectTeacher && <><td>{formatScore(getFormativeAverage(grades[student.id]?.[teacherSubjectId]))}</td><td>{formatScore(getSummativeAverage(grades[student.id]?.[teacherSubjectId]))}</td></>}{visibleSubjects.map((subject) => <td key={subject.id}>{formatScore(getFinalGrade(grades[student.id]?.[subject.id]))}</td>)}{!isSubjectTeacher && <><td><strong>{formatScore(row?.total)}</strong></td><td><span className={`rank-badge ${(row?.rank ?? 99) <= 3 ? 'rank-badge--top' : ''}`}>{row?.rank ?? '—'}</span></td></>}</tr>;
          })}</tbody><tfoot><tr><td colSpan={2}>RATA-RATA</td>{isSubjectTeacher && <><td>{formatScore(formativeAverage)}</td><td>{formatScore(summativeAverage)}</td></>}{visibleSubjects.map((subject) => <td key={subject.id}>{formatScore(getClassSubjectAverage(subject.id, students, grades))}</td>)}{!isSubjectTeacher && <><td>{formatScore(average(ranking.map((row) => row.total).filter((total) => total > 0)))}</td><td>—</td></>}</tr></tfoot></table></div>
          <footer className="table-footer"><span>Nilai akhir adalah rata-rata asesmen formatif dan sumatif. Peringkat dihitung dari jumlah nilai.</span>{isSubjectTeacher ? <strong>Aturan Nilai Akhir: (Rata-Rata Formatif + Rata-Rata Sumatif) ÷ 2</strong> : <strong>{students.length} peserta didik</strong>}</footer>
          <div className="recap-signatures"><div><p><span className="recap-signatures__acknowledgement">Mengetahui,</span><br /><span className="recap-signatures__role">Kepala Sekolah</span></p><strong>{settings.headmaster}</strong><span>NIP. {settings.headmasterNip}</span></div><div><p><span className="recap-signatures__date">{settings.reportPlaceDate}</span><br /><span className="recap-signatures__role">Wali Kelas {settings.className}</span></p><strong>{settings.homeroomTeacher}</strong><span>NIP. {settings.homeroomNip}</span></div></div>
        </section>
      )}
    </div>
  );
}
