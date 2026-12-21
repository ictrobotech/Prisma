import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Printer, ScrollText, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyState, PageHeader } from '../components/UI';
import { RaporDocument, RekapDocument } from '../components/RaporDocument';
import { formatScore, getFinalGrade, getFormativeAverage, getSummativeAverage } from '../lib/calculations';
import { createXlsxWorkbookBytes, downloadZip } from '../lib/download';
import type { ZipFile } from '../lib/download';
import { createRaporPdfBytes } from '../lib/rapor-pdf';
import { buildRaporSheets, getRankMap } from '../lib/rapor';
import type { RaporData } from '../lib/rapor';
import { getPeriodKey } from '../lib/periods';
import type { PeriodFields } from '../lib/periods';
import type { GradeArchiveEntry, Student } from '../types';

const dateFormatter = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const allOption = 'semua';
const allStudentsOption = 'seluruh-kelas';

interface RaporPrintJob {
  title: string;
  students: Student[];
  withRecap: boolean;
}

interface RaporExportJob {
  title: string;
  zipName: string;
  xlsxName: string;
  pdfNames: string[];
  data: RaporData;
  rankMap: ReturnType<typeof getRankMap>;
  students: Student[];
}

const toFileSegment = (value: string) => value.trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');

export function Archive() {
  const { archive, gradeArchive, setGradeArchive, showToast, students, subjects, grades, settings, coActivities, coGrades, extraGrades, extraNotes, reportInfo, periodSnapshots } = useApp();
  const [chosenPeriodKey, setChosenPeriodKey] = useState(() => getPeriodKey(settings));
  const [archivePeriodFilter, setArchivePeriodFilter] = useState(allOption);
  const [subjectFilter, setSubjectFilter] = useState(allOption);
  const [raporTarget, setRaporTarget] = useState(allStudentsOption);
  const [printJob, setPrintJob] = useState<RaporPrintJob | null>(null);
  const [exportJob, setExportJob] = useState<RaporExportJob | null>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  const activeKey = getPeriodKey(settings);
  const activeData: RaporData = { students, subjects, grades, settings, coActivities, coGrades, extraGrades, extraNotes, reportInfo };
  const raporPeriods = useMemo(() => {
    const periods = new Map<string, PeriodFields>([[activeKey, settings]]);
    Object.entries(periodSnapshots).forEach(([key, snapshot]) => {
      if (!periods.has(key)) periods.set(key, snapshot.settings);
    });
    return [...periods.entries()]
      .map(([key, period]) => ({ key, academicYear: period.academicYear, semester: period.semester }))
      .sort((first, second) => second.academicYear.localeCompare(first.academicYear) || second.semester.localeCompare(first.semester));
  }, [activeKey, settings, periodSnapshots]);
  const selectedPeriod = raporPeriods.find((period) => period.key === chosenPeriodKey) ?? raporPeriods[0];
  const academicYearOptions = [...new Set(raporPeriods.map((period) => period.academicYear))];
  const semesterOptions = raporPeriods.filter((period) => period.academicYear === selectedPeriod.academicYear).map((period) => period.semester);
  const raporData: RaporData = selectedPeriod.key === activeKey ? activeData : periodSnapshots[selectedPeriod.key] ?? activeData;
  const rankMap = getRankMap(raporData);
  const selectedStudent = raporData.students.find((student) => student.id === raporTarget) ?? null;
  const raporTargets = selectedStudent ? [selectedStudent] : raporData.students;
  const periodSegment = toFileSegment(`${selectedPeriod.academicYear} ${selectedPeriod.semester}`);
  const studentFileBase = (student: Student) => `rapor-${toFileSegment(student.name)}-${toFileSegment(student.nisn)}-${periodSegment}`;
  const raporBaseName = selectedStudent ? studentFileBase(selectedStudent) : `rapor-kelas-${toFileSegment(raporData.settings.className)}-${periodSegment}`;
  const raporTitle = selectedStudent ? `Rapor ${selectedStudent.name}` : `Rapor Kelas ${raporData.settings.className}`;

  useEffect(() => {
    if (!printJob) return undefined;
    const previousTitle = document.title;
    const finishPrint = () => setPrintJob(null);
    document.title = printJob.title;
    document.body.classList.add('rapor-printing');
    window.addEventListener('afterprint', finishPrint);
    const timer = window.setTimeout(() => window.print(), 150);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('afterprint', finishPrint);
      document.body.classList.remove('rapor-printing');
      document.title = previousTitle;
    };
  }, [printJob]);

  useEffect(() => {
    if (!exportJob || !exportRef.current) return undefined;
    let active = true;
    const articles = Array.from(exportRef.current.querySelectorAll('article.rapor-doc'));
    const buildFiles = async () => {
      const files: ZipFile[] = [{ name: exportJob.xlsxName, data: createXlsxWorkbookBytes(buildRaporSheets(exportJob.data, exportJob.students)) }];
      for (const [index, article] of articles.entries()) {
        const pdfBytes = await createRaporPdfBytes(article.outerHTML);
        if (!active) return null;
        files.push({ name: exportJob.pdfNames[index], data: pdfBytes });
      }
      return files;
    };
    buildFiles()
      .then((files) => {
        if (!active || !files) return;
        downloadZip(exportJob.zipName, files);
        showToast(`${exportJob.title} berhasil diunduh (Excel dan PDF).`);
      })
      .catch(() => {
        if (active) showToast('PDF rapor gagal dibuat. Silakan coba lagi.', 'error');
      })
      .finally(() => {
        if (active) setExportJob(null);
      });
    return () => {
      active = false;
    };
  }, [exportJob, showToast]);

  const chooseAcademicYear = (academicYear: string) => {
    const semesters = raporPeriods.filter((period) => period.academicYear === academicYear).map((period) => period.semester);
    const semester = semesters.includes(selectedPeriod.semester) ? selectedPeriod.semester : semesters[0];
    setChosenPeriodKey(`${academicYear}|${semester}`);
    setRaporTarget(allStudentsOption);
  };

  const chooseSemester = (semester: string) => {
    setChosenPeriodKey(`${selectedPeriod.academicYear}|${semester}`);
    setRaporTarget(allStudentsOption);
  };

  const downloadRaporPackage = () => {
    if (!raporTargets.length || exportJob) return;
    setExportJob({
      title: raporTitle,
      zipName: `${raporBaseName}.zip`,
      xlsxName: `${raporBaseName}.xlsx`,
      pdfNames: raporTargets.map((student) => `${studentFileBase(student)}.pdf`),
      data: raporData,
      rankMap,
      students: raporTargets,
    });
  };

  const printRapor = () => {
    if (!raporTargets.length) return;
    setPrintJob({ title: raporTitle, students: raporTargets, withRecap: !selectedStudent });
  };

  const archivePeriods = useMemo(() => [...new Set(gradeArchive.map((entry) => `${entry.academicYear}|${entry.semester}`))], [gradeArchive]);
  const subjectOptions = useMemo(() => [...new Map(gradeArchive.map((entry) => [entry.subjectId, entry.subjectName])).entries()], [gradeArchive]);

  const visibleEntries = useMemo(() => gradeArchive
    .filter((entry) => archivePeriodFilter === allOption || `${entry.academicYear}|${entry.semester}` === archivePeriodFilter)
    .filter((entry) => subjectFilter === allOption || entry.subjectId === subjectFilter)
    .sort((first, second) => first.subjectName.localeCompare(second.subjectName, 'id') || first.studentName.localeCompare(second.studentName, 'id')), [gradeArchive, archivePeriodFilter, subjectFilter]);

  const deleteGradeArchive = (entry: GradeArchiveEntry) => {
    if (!window.confirm(`Hapus permanen arsip nilai ${entry.studentName} — ${entry.subjectName}? Data yang dihapus tidak dapat dikembalikan.`)) return;
    setGradeArchive((current) => current.filter((item) => item.id !== entry.id));
    showToast(`Arsip nilai ${entry.studentName} telah dihapus permanen.`, 'info');
  };

  return (
    <div className="archive-page">
      <PageHeader eyebrow="Arsip data" title="Laporan" description="Unduh rapor lengkap per murid atau seluruh kelas per tahun ajaran dan semester, serta arsip nilai mapel. Nilai yang dihapus dari dashboard guru mapel atau wali kelas tetap tersimpan di sini sampai dihapus permanen oleh admin." />
      <section className="card rapor-download">
        <header className="card__header">
          <div><h2>Unduh Rapor Lengkap</h2><p>Satu unduhan berisi berkas Excel dan PDF. Periode yang sudah diganti otomatis tersimpan dan dapat diunduh di sini.</p></div>
          <div className="archive-filters">
            <select value={selectedPeriod.academicYear} onChange={(event) => chooseAcademicYear(event.target.value)} aria-label="Tahun ajaran">
              {academicYearOptions.map((academicYear) => <option key={academicYear} value={academicYear}>{academicYear}</option>)}
            </select>
            <select value={selectedPeriod.semester} onChange={(event) => chooseSemester(event.target.value)} aria-label="Semester">
              {semesterOptions.map((semester) => <option key={semester} value={semester}>{semester}</option>)}
            </select>
            <select value={raporTarget} onChange={(event) => setRaporTarget(event.target.value)} aria-label="Pilih rapor">
              <option value={allStudentsOption}>Seluruh kelas ({raporData.students.length} murid)</option>
              {raporData.students.map((student) => <option key={student.id} value={student.id}>{student.name} — {student.nisn}</option>)}
            </select>
            <button type="button" className="button button--secondary" onClick={downloadRaporPackage} disabled={exportJob !== null}><Download size={17} /> {exportJob ? 'Menyiapkan...' : 'Unduh Excel & PDF'}</button>
            <button type="button" className="button button--primary" onClick={printRapor}><Printer size={17} /> Cetak / Simpan PDF</button>
          </div>
        </header>
      </section>
      <section className="card">
        <header className="card__header">
          <div><h2>Arsip Nilai Mapel</h2><p>{visibleEntries.length} dari {gradeArchive.length} catatan nilai</p></div>
          <div className="archive-filters">
            <select value={archivePeriodFilter} onChange={(event) => setArchivePeriodFilter(event.target.value)} aria-label="Filter periode">
              <option value={allOption}>Semua periode</option>
              {archivePeriods.map((period) => {
                const [academicYear, semester] = period.split('|');
                return <option key={period} value={period}>{academicYear} • {semester}</option>;
              })}
            </select>
            <select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)} aria-label="Filter mata pelajaran">
              <option value={allOption}>Semua mapel</option>
              {subjectOptions.map(([subjectId, subjectName]) => <option key={subjectId} value={subjectId}>{subjectName}</option>)}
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
      {printJob && createPortal(
        <div className="rapor-print-job">
          {printJob.students.map((student) => <RaporDocument key={student.id} data={raporData} student={student} rankMap={rankMap} />)}
          {printJob.withRecap && <RekapDocument data={raporData} rankMap={rankMap} />}
        </div>,
        document.body,
      )}
      {exportJob && createPortal(
        <div hidden ref={exportRef}>
          {exportJob.students.map((student) => <RaporDocument key={student.id} data={exportJob.data} student={student} rankMap={exportJob.rankMap} />)}
        </div>,
        document.body,
      )}
    </div>
  );
}
