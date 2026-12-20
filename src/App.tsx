import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { useAuth } from './context/AuthContext';
import { TeacherDashboard } from './pages/TeacherDashboard';
import { Accounts } from './pages/Accounts';
import { Archive } from './pages/Archive';
import { Dashboard } from './pages/Dashboard';
import { Identity } from './pages/Identity';
import { Login } from './pages/Login';
import { Students } from './pages/Students';
import { Assessments } from './pages/Assessments';
import { Objectives } from './pages/Objectives';
import { CoCurricular } from './pages/CoCurricular';
import { Extracurricular } from './pages/Extracurricular';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';

function HomeDashboard() {
  const { session } = useAuth();
  return session?.role === 'guru' ? <TeacherDashboard /> : <Dashboard />;
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  if (!session) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<HomeDashboard />} />
        <Route path="/identitas" element={<Identity />} />
        <Route path="/siswa" element={<Students />} />
        <Route path="/nilai" element={<Assessments />} />
        <Route path="/tujuan-pembelajaran" element={<Objectives />} />
        <Route path="/kokurikuler" element={<CoCurricular />} />
        <Route path="/ekstrakurikuler" element={<Extracurricular />} />
        <Route path="/rapor" element={<Reports />} />
        <Route path="/akun" element={<Accounts />} />
        <Route path="/laporan" element={<Archive />} />
        <Route path="/pengaturan" element={<Settings />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
