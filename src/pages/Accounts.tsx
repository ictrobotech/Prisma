import { useState } from 'react';
import type { FormEvent } from 'react';
import { Eye, EyeOff, Pencil, Trash2, UserPlus } from 'lucide-react';
import { extraActivities, useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import type { Account } from '../context/AuthContext';
import { getRoleLabel } from '../lib/access';
import type { AccountRole } from '../lib/access';
import { PageHeader } from '../components/UI';

export function Accounts() {
  const { subjects, showToast } = useApp();
  const { accounts, addAccount, updateAccount, removeAccount } = useAuth();
  const [form, setForm] = useState({ name: '', username: '', password: '', role: 'guru' as AccountRole, subjectId: subjects[0]?.id ?? '', activityId: extraActivities[0]?.id ?? '' });
  const [formError, setFormError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);

  const subjectName = (subjectId?: string) => subjects.find((subject) => subject.id === subjectId)?.name ?? '-';
  const activityName = (activityId?: string) => extraActivities.find((activity) => activity.id === activityId)?.name ?? '-';

  const resetForm = () => {
    setForm({ ...form, name: '', username: '', password: '' });
    setEditingId(null);
    setFormError('');
    setShowPassword(false);
  };

  const startEdit = (account: Account) => {
    setEditingId(account.id);
    setForm({ name: account.name, username: account.username, password: account.password, role: account.role, subjectId: account.subjectId ?? subjects[0]?.id ?? '', activityId: account.activityId ?? extraActivities[0]?.id ?? '' });
    setFormError('');
    setShowPassword(false);
  };

  const saveAccount = (event: FormEvent) => {
    event.preventDefault();
    const account = { name: form.name, username: form.username, password: form.password, role: form.role, subjectId: form.role === 'guru' ? form.subjectId : undefined, activityId: form.role === 'pembina' ? form.activityId : undefined };
    const error = editingId ? updateAccount(editingId, account) : addAccount(account);
    if (error) {
      setFormError(error);
      return;
    }
    showToast(editingId ? 'Akun berhasil diperbarui.' : 'Akun berhasil ditambahkan.');
    resetForm();
  };

  const togglePassword = (id: string) => setRevealedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);

  const deleteAccount = (id: string, name: string) => {
    if (!window.confirm(`Hapus akun ${name}?`)) return;
    removeAccount(id);
    showToast(`Akun ${name} telah dihapus.`, 'info');
  };

  return (
    <div className="accounts-page">
      <PageHeader eyebrow="Administrasi" title="Kelola Akun" description="Tambahkan akun wali kelas, guru mapel, dan pembina ekstrakurikuler." />
      <div className="accounts-layout">
        <section className="card">
          <header className="card__header"><div><h2>Daftar Akun</h2><p>{accounts.length} akun terdaftar</p></div></header>
          <div className="table-scroll">
            <table className="data-table accounts-table">
              <thead><tr><th>Nama</th><th>Peran</th><th>Username</th><th>Password</th><th>Mata Pelajaran</th><th>Aksi</th></tr></thead>
              <tbody>
                {accounts.map((account) => (
                  <tr key={account.id}>
                    <td><strong>{account.name}</strong></td>
                    <td>{getRoleLabel(account.role)}{account.role === 'pembina' && <small>{activityName(account.activityId)}</small>}</td>
                    <td>{account.username || '-'}</td>
                    <td>{account.role === 'guru' || account.role === 'wali' ? (
                      <div className="row-actions">
                        <span className="account-password">{revealedIds.includes(account.id) ? account.password : '••••••••'}</span>
                        <button type="button" onClick={() => togglePassword(account.id)} title={revealedIds.includes(account.id) ? 'Sembunyikan password' : 'Tampilkan password'} aria-label={`${revealedIds.includes(account.id) ? 'Sembunyikan' : 'Tampilkan'} password ${account.name}`}>{revealedIds.includes(account.id) ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                      </div>
                    ) : '-'}</td>
                    <td>{account.role === 'guru' ? subjectName(account.subjectId) : '-'}</td>
                    <td>
                      <div className="row-actions">
                        {account.role !== 'admin' && <>
                          <button onClick={() => startEdit(account)} title="Edit akun" aria-label={`Edit akun ${account.name}`}><Pencil size={17} /></button>
                          <button onClick={() => deleteAccount(account.id, account.name)} title="Hapus akun" aria-label={`Hapus akun ${account.name}`}><Trash2 size={17} /></button>
                        </>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <form className="card accounts-form" onSubmit={saveAccount}>
          <header className="card__header"><div><h2>{editingId ? <Pencil size={18} /> : <UserPlus size={18} />} {editingId ? 'Edit Akun' : 'Tambah Akun'}</h2><p>{editingId ? 'Perubahan langsung berlaku saat disimpan.' : 'Akun baru langsung bisa digunakan untuk masuk.'}</p></div></header>
          <label className="form-field"><span>Nama lengkap</span><input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Nama guru" required /></label>
          <label className="form-field"><span>Peran</span>
            <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as AccountRole })}>
              <option value="guru">Guru Mapel</option>
              <option value="wali">Wali Kelas</option>
              <option value="pembina">Pembina Ekstrakurikuler</option>
            </select>
          </label>
          {form.role === 'guru' && (
            <label className="form-field"><span>Mata pelajaran</span>
              <select value={form.subjectId} onChange={(event) => setForm({ ...form, subjectId: event.target.value })}>
                {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
              </select>
            </label>
          )}
          {form.role === 'pembina' && (
            <label className="form-field"><span>Ekstrakurikuler</span>
              <select value={form.activityId} onChange={(event) => setForm({ ...form, activityId: event.target.value })}>
                {extraActivities.map((activity) => <option key={activity.id} value={activity.id}>{activity.name}</option>)}
              </select>
            </label>
          )}
          {form.role !== 'pembina' && <>
            <label className="form-field"><span>Username</span><input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} autoComplete="off" required /></label>
            <label className="form-field"><span>Password</span>
              <span className="password-field">
                <input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} autoComplete="new-password" required />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </span>
            </label>
          </>}
          {formError && <p className="login-error" role="alert">{formError}</p>}
          <button className="button button--primary button--full" type="submit">{editingId ? <Pencil size={17} /> : <UserPlus size={17} />} {editingId ? 'Simpan Perubahan' : 'Simpan Akun'}</button>
          {editingId && <button className="button button--secondary button--full" type="button" onClick={resetForm}>Batal</button>}
        </form>
      </div>
    </div>
  );
}
