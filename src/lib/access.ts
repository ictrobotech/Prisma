import { ClipboardPenLine, FileText, LayoutDashboard, ListChecks, ScrollText, School, Settings, Shapes, Trophy, UserCog, UsersRound } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type UserRole = 'admin' | 'wali' | 'guru';
export type AccountRole = UserRole | 'pembina';

export interface NavItem { to: string; label: string; icon: LucideIcon }
export interface NavSection { label: string; items: NavItem[] }

const dashboard: NavItem = { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard };
const identity: NavItem = { to: '/identitas', label: 'Identitas', icon: School };
const students: NavItem = { to: '/siswa', label: 'Data Murid', icon: UsersRound };
const scoring: NavItem = { to: '/nilai', label: 'Input Nilai', icon: ClipboardPenLine };
const valueMenu: NavItem = { to: '/nilai', label: 'Nilai', icon: ClipboardPenLine };
const objectives: NavItem = { to: '/tujuan-pembelajaran', label: 'Tujuan & Materi', icon: ListChecks };
const coCurricular: NavItem = { to: '/kokurikuler', label: 'Kokurikuler', icon: Shapes };
const extraCurricular: NavItem = { to: '/ekstrakurikuler', label: 'Ekstrakurikuler', icon: Trophy };
const report: NavItem = { to: '/rapor', label: 'Rapor & Rekap', icon: FileText };
const recap: NavItem = { to: '/rapor', label: 'Rekap Nilai', icon: FileText };
const accounts: NavItem = { to: '/akun', label: 'Kelola Akun', icon: UserCog };
const archive: NavItem = { to: '/laporan', label: 'Laporan', icon: ScrollText };
const settings: NavItem = { to: '/pengaturan', label: 'Pengaturan', icon: Settings };

const navigationByRole: Record<UserRole, NavSection[]> = {
  admin: [
    { label: 'Ruang kerja', items: [dashboard, identity, students] },
    { label: 'Penilaian', items: [valueMenu, objectives] },
    { label: 'Hasil belajar', items: [report] },
    { label: 'Administrasi', items: [accounts, archive] },
  ],
  wali: [
    { label: 'Ruang kerja', items: [dashboard, students] },
    { label: 'Penilaian', items: [valueMenu, coCurricular, extraCurricular] },
    { label: 'Hasil belajar', items: [report] },
  ],
  guru: [
    { label: 'Ruang kerja', items: [dashboard, students] },
    { label: 'Penilaian', items: [scoring, objectives] },
    { label: 'Hasil belajar', items: [recap] },
  ],
};

export function getNavigation(role: UserRole): NavSection[] {
  return navigationByRole[role];
}

export function getBottomNavigation(role: UserRole): NavItem[] {
  return role === 'admin' ? [settings] : [];
}

export function canAccess(role: UserRole, pathname: string): boolean {
  if (pathname === '/dashboard') return true;
  const paths = [...navigationByRole[role].flatMap((section) => section.items), ...getBottomNavigation(role)].map((item) => item.to);
  return paths.includes(pathname);
}

export function getRoleLabel(role: AccountRole): string {
  return { admin: 'Admin', wali: 'Wali Kelas', guru: 'Guru Mapel', pembina: 'Pembina Ekstrakurikuler' }[role];
}
