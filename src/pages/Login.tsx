import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, ClipboardPenLine, Eye, EyeOff, FileText, Shapes, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../context/AuthContext';

const roles: { value: UserRole; label: string; description: string; icon: typeof ShieldCheck }[] = [
  { value: 'admin', label: 'Admin', description: 'Kelola identitas, murid, dan rapor', icon: ShieldCheck },
  { value: 'wali', label: 'Wali Kelas', description: 'Input nilai dan rapor kelas', icon: UserRound },
];

export function Login() {
  const { session, login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState<UserRole>('admin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const selectedRole = roles.find((item) => item.value === role) ?? roles[0];

  useEffect(() => {
    document.title = 'Masuk — PRISMA';
  }, []);

  if (session) return <Navigate to="/dashboard" replace />;

  const chooseRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setErrorMessage('');
  };

  const submitLogin = (event: React.FormEvent) => {
    event.preventDefault();
    if (!login(role, username, password)) {
      setErrorMessage(`Username atau password ${selectedRole.label} tidak sesuai.`);
      return;
    }
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="login-page">
      <section className="login-hero" aria-label="Informasi PRISMA">
        <div className="login-brand">
          <img src="/prisma-mark.png" alt="" />
          <div><strong>PRI<span>SMA</span></strong><small>SMP Labschool UNTAD Palu</small></div>
        </div>
        <div className="login-hero__content">
          <span className="login-eyebrow">Ruang rapor digital</span>
          <h2>Nilai tercatat.<br />Rapor <em>terarah.</em></h2>
          <p>Satu ruang untuk pengelolaan nilai, kokurikuler, dan rapor peserta didik.</p>
        </div>
        <div className="login-stack" aria-hidden="true">
          <div className="login-stack__card login-stack__card--gold"><ClipboardPenLine size={18} /><span>Penilaian</span><strong>Input nilai</strong></div>
          <div className="login-stack__card login-stack__card--light"><Shapes size={18} /><span>Kokurikuler</span><strong>Capaian murid</strong></div>
          <div className="login-stack__card login-stack__card--mint"><FileText size={18} /><span>Rapor</span><strong>Cetak dan PDF</strong></div>
        </div>
        <small className="login-copyright">© 2026 PRISMA. All rights reserved</small>
      </section>

      <section className="login-panel">
        <div className="login-form-wrap">
          <span className="login-eyebrow login-eyebrow--dark">Selamat datang kembali</span>
          <h1>Masuk ke PRISMA</h1>
          <p className="login-lead">Pilih peran Anda lalu gunakan akun yang diberikan sekolah.</p>

          <div className="login-roles" role="group" aria-label="Pilih peran">
            {roles.map((item) => (
              <button key={item.value} type="button" className={`login-role ${role === item.value ? 'login-role--active' : ''}`} aria-pressed={role === item.value} onClick={() => chooseRole(item.value)}>
                <item.icon size={18} />
                <span><strong>{item.label}</strong><small>{item.description}</small></span>
              </button>
            ))}
          </div>

          <form className="login-form" onSubmit={submitLogin}>
            <label className="form-field"><span>Username</span><input value={username} onChange={(event) => { setUsername(event.target.value); setErrorMessage(''); }} placeholder={`Username ${selectedRole.label}`} autoComplete="username" required /></label>
            <label className="form-field"><span>Password</span>
              <span className="login-password">
                <input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => { setPassword(event.target.value); setErrorMessage(''); }} placeholder="Password akun Anda" autoComplete="current-password" required />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </span>
            </label>
            {errorMessage && <p className="login-error" role="alert"><AlertCircle size={16} /> {errorMessage}</p>}
            <button className="login-submit" type="submit">Masuk sebagai {selectedRole.label} <ArrowRight size={18} /></button>
          </form>

          <p className="login-help">Belum memiliki akun atau lupa password? Hubungi admin sekolah untuk bantuan.</p>
          <div className="login-divider" />
          <p className="login-status"><span /> Akses terbatas untuk admin dan wali kelas.</p>
        </div>
      </section>
    </div>
  );
}
