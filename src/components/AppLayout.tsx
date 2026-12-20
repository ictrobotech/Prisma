import { useEffect, useMemo, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ClipboardPenLine,
  Cloud,
  FileText,
  Menu,
  LogOut,
  Search,
  Shapes,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { canAccess, getBottomNavigation, getNavigation, getRoleLabel } from '../lib/access';
import type { UserRole } from '../lib/access';
import { Avatar, Logo, Modal, Toast } from './UI';

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/identitas': 'Identitas',
  '/siswa': 'Data Murid',
  '/nilai': 'Nilai',
  '/tujuan-pembelajaran': 'Tujuan & Materi',
  '/kokurikuler': 'Kokurikuler',
  '/ekstrakurikuler': 'Ekstrakurikuler',
  '/rapor': 'Rapor & Rekap',
  '/akun': 'Kelola Akun',
  '/laporan': 'Laporan',
  '/pengaturan': 'Pengaturan',
};

const getPageTitle = (role: UserRole, pathname: string) => {
  if (role === 'guru' && pathname === '/rapor') return 'Rekap Nilai';
  if (role === 'guru' && pathname === '/nilai') return 'Input Nilai';
  return pageTitles[pathname];
};

export function AppLayout() {
  const { students, settings, setSettings, subjects } = useApp();
  const { session, logout } = useAuth();
  const role = session?.role ?? 'wali';
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setSidebarOpen(false);
    setNotificationsOpen(false);
    document.title = `${getPageTitle(role, location.pathname) ?? 'PRISMA'} — PRISMA`;
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener('keydown', handleShortcut);
    return () => document.removeEventListener('keydown', handleShortcut);
  }, []);

  const searchResults = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return students.slice(0, 5);
    return students.filter((student) => `${student.name} ${student.nis} ${student.nisn}`.toLowerCase().includes(normalized)).slice(0, 6);
  }, [query, students]);

  const openStudent = (studentId: string) => {
    setSearchOpen(false);
    setQuery('');
    navigate(`/rapor?siswa=${studentId}`);
  };

  const subjectName = subjects.find((subject) => subject.id === session?.subjectId)?.shortName;
  const profileName = role === 'wali' ? settings.homeroomTeacher.split(',')[0] : session?.name ?? 'Pengguna';
  const profileRole = role === 'wali' ? `Wali Kelas ${settings.className}` : role === 'guru' ? `Guru Mapel ${subjectName ?? ''}`.trim() : getRoleLabel(role);

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="sidebar-overlay" onClick={() => setSidebarOpen(false)} aria-label="Tutup navigasi" />}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar__top">
          <Logo />
          <button className="sidebar__close" onClick={() => setSidebarOpen(false)} aria-label="Tutup menu"><X size={20} /></button>
        </div>
        <nav className="sidebar__nav" aria-label="Navigasi utama">
          {getNavigation(role).map((section) => (
            <div className="nav-section" key={section.label}>
              <span className="nav-section__label">{section.label}</span>
              {section.items.map((item) => (
                <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-item ${isActive ? 'nav-item--active' : ''}`}>
                  <item.icon size={19} strokeWidth={1.8} />
                  <span>{item.label}</span>
                  <i />
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar__bottom">
          {getBottomNavigation(role).map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-item ${isActive ? 'nav-item--active' : ''}`}>
              <item.icon size={19} strokeWidth={1.8} /><span>{item.label}</span>
            </NavLink>
          ))}
          <div className="sidebar__profile">
            <Avatar name={profileName} />
            <div><strong>{profileName}</strong><span>{profileRole}</span></div>
            <button className="sidebar__logout" onClick={logout} aria-label="Keluar" title="Keluar"><LogOut size={16} /></button>
          </div>
          <small className="sidebar__version">© 2026 PRISMA. All rights reserved</small>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="topbar__left">
            <button className="icon-button topbar__menu" onClick={() => setSidebarOpen(true)} aria-label="Buka navigasi"><Menu size={22} /></button>
            <div className="topbar__breadcrumb"><span>PRISMA</span><i>/</i><strong>{getPageTitle(role, location.pathname)}</strong></div>
          </div>
          <div className="topbar__right">
            <button className="search-trigger" onClick={() => setSearchOpen(true)}><Search size={17} /><span>Cari siswa...</span><kbd>Ctrl K</kbd></button>
            <div className="period-selects">
              <select aria-label="Tahun pelajaran" value={settings.academicYear} onChange={(event) => setSettings((current) => ({ ...current, academicYear: event.target.value }))}>
                <option>2026/2027</option><option>2025/2026</option><option>2024/2025</option>
              </select>
              <select aria-label="Semester" value={settings.semester} onChange={(event) => setSettings((current) => ({ ...current, semester: event.target.value }))}>
                <option>Ganjil</option><option>Genap</option>
              </select>
            </div>
            <span className="demo-badge"><Cloud size={15} /> Mode demo</span>
            <div className="notification-wrap">
              <button className="icon-button notification-button" onClick={() => setNotificationsOpen((open) => !open)} aria-label="Notifikasi"><Bell size={20} /><i /></button>
              {notificationsOpen && (
                <div className="notification-panel">
                  <div><strong>Notifikasi</strong><span>3 baru</span></div>
                  {canAccess(role, '/nilai') && <button onClick={() => navigate('/nilai')}><span className="notice-icon notice-icon--amber"><ClipboardPenLine size={17} /></span><p><strong>Periksa kelengkapan nilai</strong><small>Beberapa asesmen masih belum terisi.</small></p></button>}
                  {canAccess(role, '/rapor') && <button onClick={() => navigate('/rapor')}><span className="notice-icon notice-icon--green"><FileText size={17} /></span><p><strong>Rapor siap ditinjau</strong><small>Pratinjau rapor kelas {settings.className} tersedia.</small></p></button>}
                  {canAccess(role, '/kokurikuler') && <button onClick={() => navigate('/kokurikuler')}><span className="notice-icon notice-icon--blue"><Shapes size={17} /></span><p><strong>Penilaian kokurikuler</strong><small>Pastikan seluruh capaian telah dilengkapi.</small></p></button>}
                </div>
              )}
            </div>
            <button className="topbar__avatar" onClick={() => navigate('/pengaturan')} aria-label="Buka pengaturan profil"><Avatar name={settings.homeroomTeacher} size="small" /></button>
          </div>
        </header>
        <main className="main-content">{canAccess(role, location.pathname) ? <Outlet /> : <Navigate to="/dashboard" replace />}</main>
      </div>

      <Modal open={searchOpen} onClose={() => setSearchOpen(false)} title="Pencarian cepat" description="Temukan siswa atau buka halaman yang Anda butuhkan.">
        <div className="global-search"><Search size={20} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ketik nama, NIS, atau NISN siswa..." /></div>
        <div className="search-results">
          <span className="search-results__label">{query ? `${searchResults.length} siswa ditemukan` : 'Akses cepat siswa'}</span>
          {searchResults.map((student) => (
            <button key={student.id} onClick={() => openStudent(student.id)}><Avatar name={student.name} size="small" /><div><strong>{student.name}</strong><span>NIS {student.nis} • NISN {student.nisn}</span></div><FileText size={17} /></button>
          ))}
          {!searchResults.length && <p className="search-empty">Tidak ada siswa yang cocok dengan pencarian.</p>}
        </div>
      </Modal>
      <Toast />
    </div>
  );
}
