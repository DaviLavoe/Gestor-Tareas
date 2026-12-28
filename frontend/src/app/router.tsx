import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthPage } from '../features/auth/pages/AuthPage';
import { useAuthStore } from '../features/auth/store/auth.store';
import { WorkspacePage } from '../features/boards/pages/WorkspacePage';

function ProtectedRoute() {
  const { user, initialized } = useAuthStore();
  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F6F3] text-sm text-[#64635E]">
        Cargando Kinetik…
      </div>
    );
  }
  return user ? <WorkspacePage /> : <Navigate to="/auth" replace />;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/" element={<ProtectedRoute />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
