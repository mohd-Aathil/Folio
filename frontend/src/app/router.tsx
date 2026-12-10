import { Suspense, lazy, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { LandingPage } from '../features/landing/LandingPage';
import { LoginPage } from '../features/auth/LoginPage';
import { SignupPage } from '../features/auth/SignupPage';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage';
import { WelcomePage } from '../features/auth/WelcomePage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { AppShell } from '../components/layout/AppShell';

const NotebookWorkspace = lazy(() => import('../features/editor/NotebookWorkspace'));
const NotebookSettingsPage = lazy(() => import('../features/notebooks/NotebookSettingsPage'));
const ReadingPage = lazy(() => import('../features/reading/ReadingPage'));

function FullPageSpinner({ label }: { label: string }) {
  return (
    <div className="flex h-dvh w-full flex-col items-center justify-center gap-3 bg-ivory">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-brown/70 border-t-transparent" />
      <p className="text-xs uppercase tracking-[0.2em] text-muted">{label}</p>
    </div>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  const status = useAuthStore((s) => s.status);
  const profile = useAuthStore((s) => s.profile);
  const profileLoaded = useAuthStore((s) => s.profileLoaded);
  const location = useLocation();

  if (status === 'loading' || (status === 'signedIn' && !profileLoaded)) {
    return <FullPageSpinner label="Opening Folio" />;
  }
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!profile) return <Navigate to="/welcome" replace />;
  return <>{children}</>;
}

function RedirectIfSignedIn({ children }: { children: ReactNode }) {
  const status = useAuthStore((s) => s.status);
  const profile = useAuthStore((s) => s.profile);
  const profileLoaded = useAuthStore((s) => s.profileLoaded);
  if (status === 'signedIn' && profileLoaded) {
    return <Navigate to={profile ? '/app' : '/welcome'} replace />;
  }
  if (status === 'signedIn') return <FullPageSpinner label="Opening Folio" />;
  return <>{children}</>;
}

export function AppRoutes() {
  return (
    <Suspense fallback={<FullPageSpinner label="Turning the page" />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/login"
          element={
            <RedirectIfSignedIn>
              <LoginPage />
            </RedirectIfSignedIn>
          }
        />
        <Route
          path="/signup"
          element={
            <RedirectIfSignedIn>
              <SignupPage />
            </RedirectIfSignedIn>
          }
        />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/welcome" element={<WelcomePage />} />

        <Route
          element={
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          }
        >
          <Route path="/app" element={<DashboardPage />} />
          <Route path="/app/profile" element={<ProfilePage />} />
          <Route path="/n/:notebookId/settings" element={<NotebookSettingsPage />} />
        </Route>

        <Route
          path="/n/:notebookId"
          element={
            <RequireAuth>
              <NotebookWorkspace />
            </RequireAuth>
          }
        />
        <Route
          path="/n/:notebookId/read"
          element={
            <RequireAuth>
              <ReadingPage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
