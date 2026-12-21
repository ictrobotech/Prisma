import { useState } from 'react';
import { Cloud, Save, School, UserRound } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/UI';
import type { SchoolSettings } from '../types';
import { getPeriodKey } from '../lib/periods';

function SettingField({ label, value, onChange, required = false, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; type?: string }) {
  return <label className="form-field"><span>{label}{required && <i>*</i>}</span><input type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} /></label>;
}

export function Identity() {
  const { settings, changePeriod, showToast } = useApp();
  const [draft, setDraft] = useState<SchoolSettings>(settings);
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings);
  const update = (key: keyof SchoolSettings, value: string) => setDraft((current) => ({ ...current, [key]: value }));

  const saveIdentity = (event: React.FormEvent) => {
    event.preventDefault();
    const periodChanged = getPeriodKey(draft) !== getPeriodKey(settings);
    changePeriod(draft);
    if (!periodChanged) showToast('Identitas sekolah, penanggung jawab, dan periode akademik berhasil disimpan.');
  };

  return (
    <div>
      <PageHeader eyebrow="Konfigurasi sekolah" title="Identitas" description="Sesuaikan identitas sekolah, penanggung jawab, dan periode akademik." actions={<button className="button button--primary" type="submit" form="identity-form" disabled={!dirty}><Save size={17} /> {dirty ? 'Simpan Perubahan' : 'Tersimpan'}</button>} />

      <form id="identity-form" onSubmit={saveIdentity} className="settings-main">
        <section className="card settings-section"><header><span><School size={21} /></span><div><h2>Identitas Sekolah</h2><p>Informasi ini ditampilkan pada rapor dan rekap nilai.</p></div></header><div className="form-grid form-grid--2"><SettingField label="Nama Sekolah" value={draft.schoolName} onChange={(value) => update('schoolName', value)} required /><SettingField label="NPSN" value={draft.npsn} onChange={(value) => update('npsn', value)} required /><SettingField label="Alamat Sekolah" value={draft.address} onChange={(value) => update('address', value)} /><SettingField label="E-mail" type="email" value={draft.email} onChange={(value) => update('email', value)} /><SettingField label="Desa / Kelurahan" value={draft.village} onChange={(value) => update('village', value)} /><SettingField label="Kecamatan" value={draft.district} onChange={(value) => update('district', value)} /><SettingField label="Kabupaten / Kota" value={draft.city} onChange={(value) => update('city', value)} /><SettingField label="Provinsi" value={draft.province} onChange={(value) => update('province', value)} /><SettingField label="Kode Pos" value={draft.postalCode} onChange={(value) => update('postalCode', value)} /><SettingField label="Website" value={draft.website} onChange={(value) => update('website', value)} /></div></section>

        <section className="card settings-section"><header><span><UserRound size={21} /></span><div><h2>Penanggung Jawab</h2><p>Nama dan NIP dicantumkan pada bagian tanda tangan.</p></div></header><div className="form-grid form-grid--2"><SettingField label="Nama Kepala Sekolah" value={draft.headmaster} onChange={(value) => update('headmaster', value)} required /><SettingField label="NIP Kepala Sekolah" value={draft.headmasterNip} onChange={(value) => update('headmasterNip', value)} /><SettingField label="Nama Wali Kelas" value={draft.homeroomTeacher} onChange={(value) => update('homeroomTeacher', value)} required /><SettingField label="NIP / NUPTK Wali Kelas" value={draft.homeroomNip} onChange={(value) => update('homeroomNip', value)} /></div></section>

        <section className="card settings-section"><header><span><Cloud size={21} /></span><div><h2>Periode Akademik</h2><p>Atur konteks kelas dan semester yang sedang aktif.</p></div></header><div className="form-grid form-grid--3"><SettingField label="Kelas" value={draft.className} onChange={(value) => update('className', value)} required /><label className="form-field"><span>Fase</span><select value={draft.phase} onChange={(event) => update('phase', event.target.value)}><option>D</option><option>C</option><option>B</option><option>A</option></select></label><label className="form-field"><span>Semester</span><select value={draft.semester} onChange={(event) => update('semester', event.target.value)}><option>Ganjil</option><option>Genap</option></select></label><label className="form-field"><span>Tahun pelajaran</span><select value={draft.academicYear} onChange={(event) => update('academicYear', event.target.value)}><option>2026/2027</option><option>2025/2026</option><option>2024/2025</option></select></label><SettingField label="Tempat / Tanggal Rapor" value={draft.reportPlaceDate} onChange={(value) => update('reportPlaceDate', value)} /></div></section>
      </form>
    </div>
  );
}
