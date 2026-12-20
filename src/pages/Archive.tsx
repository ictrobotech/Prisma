import { ScrollText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyState, PageHeader } from '../components/UI';

const dateFormatter = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function Archive() {
  const { archive } = useApp();

  return (
    <div className="archive-page">
      <PageHeader eyebrow="Arsip data" title="Laporan" description="Data yang dihapus oleh admin, wali kelas, atau guru mapel tetap tersimpan sebagai riwayat di halaman ini." />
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
