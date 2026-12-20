import { useMemo, useState } from 'react';
import { ScrollText, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyState, PageHeader } from '../components/UI';
import { formatScore, getFinalGrade, getFormativeAverage, getSummativeAverage } from '../lib/calculations';
import type { GradeArchiveEntry } from '../types';

const dateFormatter = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const allOption = 'semua';

export function Archive() {
  const { archive, gradeArchive, setGradeArchive, showToast } = useApp();
  const [periodFilter, setPeriodFilter] = useState(allOption);
  const [subjectFilter, setSubjectFilter] = useState(allOption);

  const periods = useMemo(() => [...new Set(gradeArchive.map((entry) => `${entry.academicYear}|${entry.semester}`))], [gradeArchive]);
  const subjects = useMemo(() => [...new Map(gradeArchive.map((entry) => [entry.subjectId, entry.subjectName])).entries()], [gradeArchive]);

  const visibleEntries = useMemo(() => gradeArchive
    .filter((entry) => periodFilter === allOption || `${entry.academicYear}|${entry.semester}` === periodFilter)
    .filter((entry) => subjectFilter === allOption || entry.subjectId === subjectFilter)
    .sort((first, second) => first.subjectName.localeCompare(second.subjectName, 'id') || first.studentName.localeCompare(second.studentName, 'id')), [gradeArchive, periodFilter, subjectFilter]);

  const deleteGradeArchive = (entry: GradeArchiveEntry) => {
    if (!window.confirm(`Hapus permanen arsip nilai ${entry.studentName} — ${entry.subjectName}? Data yang dihapus tidak dapat dikembalikan.`)) return;
    setGradeArchive((current) => current.filter((item) => item.id !== entry.id));
    showToast(`Arsip nilai ${entry.studentName} telah dihapus permanen.`, 'info');
  };

  return (
    <div className="archive-page">
      <PageHeader eyebrow="Arsip data" title="Laporan" description="Arsip nilai mapel per semester. Nilai yang dihapus dari dashboard guru mapel atau wali kelas tetap tersimpan di sini sampai dihapus permanen oleh admin." />
      <section className="card">
        <header className="card__header">
          <div><h2>Arsip Nilai Mapel</h2><p>{visibleEntries.length} dari {gradeArchive.length} catatan nilai</p></div>
          <div className="archive-filters">
            <select value={periodFilter} onChange={(event) => setPeriodFilter(event.target.value)} aria-label="Filter periode">
              <option value={allOption}>Semua periode</option>
              {periods.map((period) => {
                const [academicYear, semester] = period.split('|');
                return <option key={period} value={period}>{academicYear} • {semester}</option>;
              })}
            </select>
            <select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)} aria-label="Filter mata pelajaran">
              <option value={allOption}>Semua mapel</option>
              {subjects.map(([subjectId, subjectName]) => <option key={subjectId} value={subjectId}>{subjectName}</option>)}
            </select>
          </div>
        </header>
        {gradeArchive.length === 0 ? (
          <EmptyState icon={<ScrollText size={24} />} title="Belum ada arsip nilai" description="Nilai yang disimpan oleh guru mapel akan otomatis diarsipkan di sini." />
        ) : visibleEntries.length === 0 ? (
          <EmptyState icon={<ScrollText size={24} />} title="Tidak ada data sesuai filter" description="Ubah filter periode atau mata pelajaran." />
        ) : (
          <div className="table-scroll">
            <table className="data-table archive-grade-table">
              <thead><tr><th>Periode</th><th>Mata Pelajaran</th><th>Nama Murid</th><th>NISN</th><th>Rata-rata Formatif</th><th>Rata-rata Sumatif</th><th>Nilai Akhir</th><th>Terakhir Diarsipkan</th><th>Aksi</th></tr></thead>
              <tbody>
                {visibleEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td>{entry.academicYear} • {entry.semester}</td>
                    <td>{entry.subjectName}</td>
                    <td><strong>{entry.studentName}</strong></td>
                    <td>{entry.nisn}</td>
                    <td>{formatScore(getFormativeAverage(entry.score))}</td>
                    <td>{formatScore(getSummativeAverage(entry.score))}</td>
                    <td>{formatScore(getFinalGrade(entry.score))}</td>
                    <td>{dateFormatter.format(new Date(entry.archivedAt))}</td>
                    <td><div className="row-actions"><button type="button" className="danger" onClick={() => deleteGradeArchive(entry)} title="Hapus permanen" aria-label={`Hapus permanen arsip ${entry.studentName} ${entry.subjectName}`}><Trash2 size={17} /></button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="card">
        <header className="card__header"><div><h2>Riwayat Penghapusan</h2><p>{archive.length} catatan tersimpan</p></div></header>
        {archive.length === 0 ? (
          <EmptyState icon={<ScrollText size={24} />} title="Belum ada data yang dihapus" description="Data murid, tujuan pembelajaran, atau lingkup materi yang dihapus akan tercatat di sini." />
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th>Waktu</th><th>Jenis</th><th>Nama</th><th>Keterangan</th><th>Dihapus oleh</th></tr></thead>
              <tbody>
                {archive.map((entry) => (
                  <tr key={entry.id}>
                    <td>{dateFormatter.format(new Date(entry.deletedAt))}</td>
                    <td>{entry.kind}</td>
                    <td><strong>{entry.title}</strong></td>
                    <td>{entry.detail}</td>
                    <td>{entry.deletedBy} <small>{entry.role}</small></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
