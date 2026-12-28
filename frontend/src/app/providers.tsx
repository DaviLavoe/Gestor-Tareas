import { useEffect, type ReactNode } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { useAuthStore } from '../features/auth/store/auth.store';
import { ToastContainer } from '../shared/components/ToastContainer';

export function AppProviders({ children }: { children: ReactNode }) {
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <BrowserRouter>
      {children}
      <ToastContainer />
    </BrowserRouter>
  );
}
