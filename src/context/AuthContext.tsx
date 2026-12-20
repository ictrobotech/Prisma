import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { AccountRole, UserRole } from '../lib/access';

export type { UserRole } from '../lib/access';

export interface AuthSession { role: UserRole; username: string; name: string; subjectId?: string }
export interface Account { id: string; role: AccountRole; name: string; username: string; password: string; subjectId?: string; activityId?: string }
export type NewAccount = Omit<Account, 'id'>;

interface AuthContextValue {
  session: AuthSession | null;
  accounts: Account[];
  login: (role: UserRole, username: string, password: string) => boolean;
  logout: () => void;
  addAccount: (account: NewAccount) => string | null;
  updateAccount: (id: string, account: NewAccount) => string | null;
  removeAccount: (id: string) => void;
}

const sessionKey = 'rapor-labschool:v1:session';
const accountsKey = 'rapor-labschool:v1:accounts';

export const demoAccounts: Account[] = [
  { id: 'admin', role: 'admin', name: 'Administrator', username: 'admin', password: 'admin123' },
  { id: 'walikelas', role: 'wali', name: 'Ratna Dewi, S.Pd.', username: 'walikelas', password: 'walikelas123' },
  { id: 'gurumapel', role: 'guru', name: 'Andi Wijaya, S.Pd.', username: 'gurumapel', password: 'gurumapel123', subjectId: 'matematika' },
];

const AuthContext = createContext<AuthContextValue | null>(null);

function readSession(): AuthSession | null {
  try {
    const saved = localStorage.getItem(sessionKey);
    return saved ? (JSON.parse(saved) as AuthSession) : null;
  } catch {
    return null;
  }
}

function readAccounts(): Account[] {
  try {
    const saved = localStorage.getItem(accountsKey);
    return saved ? (JSON.parse(saved) as Account[]) : demoAccounts;
  } catch {
    return demoAccounts;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(readSession);
  const [accounts, setAccounts] = useState<Account[]>(readAccounts);

  useEffect(() => {
    localStorage.setItem(accountsKey, JSON.stringify(accounts));
  }, [accounts]);

  const login = useCallback((role: UserRole, username: string, password: string) => {
    const account = accounts.find((item) => item.role === role && item.username === username.trim() && item.password === password);
    if (!account) return false;
    const nextSession: AuthSession = { role, username: account.username, name: account.name, subjectId: account.subjectId };
    localStorage.setItem(sessionKey, JSON.stringify(nextSession));
    setSession(nextSession);
    return true;
  }, [accounts]);

  const logout = useCallback(() => {
    localStorage.removeItem(sessionKey);
    setSession(null);
  }, []);

  const addAccount = useCallback((account: NewAccount) => {
    const username = account.username.trim();
    const isTutor = account.role === 'pembina';
    if (!account.name.trim()) return isTutor ? 'Nama wajib diisi.' : 'Nama, username, dan password wajib diisi.';
    if (isTutor) {
      if (!account.activityId) return 'Pilih ekstrakurikuler untuk pembina.';
    } else {
      if (!username || !account.password) return 'Nama, username, dan password wajib diisi.';
      if (accounts.some((item) => item.username === username)) return 'Username sudah digunakan.';
      if (account.role === 'guru' && !account.subjectId) return 'Pilih mata pelajaran untuk guru mapel.';
    }
    const id = `${account.role}-${Date.now()}`;
    setAccounts((current) => [...current, { ...account, id, name: account.name.trim(), username: isTutor ? '' : username, password: isTutor ? '' : account.password }]);
    return null;
  }, [accounts]);

  const updateAccount = useCallback((id: string, account: NewAccount) => {
    const username = account.username.trim();
    const isTutor = account.role === 'pembina';
    if (!account.name.trim()) return isTutor ? 'Nama wajib diisi.' : 'Nama, username, dan password wajib diisi.';
    if (isTutor) {
      if (!account.activityId) return 'Pilih ekstrakurikuler untuk pembina.';
    } else {
      if (!username || !account.password) return 'Nama, username, dan password wajib diisi.';
      if (accounts.some((item) => item.id !== id && item.username === username)) return 'Username sudah digunakan.';
      if (account.role === 'guru' && !account.subjectId) return 'Pilih mata pelajaran untuk guru mapel.';
    }
    setAccounts((current) => current.map((item) => item.id === id ? { ...account, id, name: account.name.trim(), username: isTutor ? '' : username, password: isTutor ? '' : account.password } : item));
    return null;
  }, [accounts]);

  const removeAccount = useCallback((id: string) => {
    setAccounts((current) => current.filter((account) => account.id !== id || account.role === 'admin'));
  }, []);

  return <AuthContext.Provider value={{ session, accounts, login, logout, addAccount, updateAccount, removeAccount }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return context;
}
