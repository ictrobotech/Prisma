import { createContext, useCallback, useContext, useState } from 'react';
import type { ReactNode } from 'react';

export type UserRole = 'admin' | 'wali';

interface AuthSession { role: UserRole; username: string }
interface AuthContextValue {
  session: AuthSession | null;
  login: (role: UserRole, username: string, password: string) => boolean;
  logout: () => void;
}

const sessionKey = 'rapor-labschool:v1:session';

export const demoAccounts: { role: UserRole; username: string; password: string }[] = [
  { role: 'admin', username: 'admin', password: 'admin123' },
  { role: 'wali', username: 'walikelas', password: 'walikelas123' },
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(readSession);

  const login = useCallback((role: UserRole, username: string, password: string) => {
    const account = demoAccounts.find((item) => item.role === role && item.username === username.trim() && item.password === password);
    if (!account) return false;
    const nextSession: AuthSession = { role: account.role, username: account.username };
    localStorage.setItem(sessionKey, JSON.stringify(nextSession));
    setSession(nextSession);
    return true;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(sessionKey);
    setSession(null);
  }, []);

  return <AuthContext.Provider value={{ session, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return context;
}
