import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { Button } from '../../components/ui/Button';
import { FieldLabel, Input } from '../../components/ui/Input';
import { loginWithEmail, loginWithGoogle } from '../../services/auth';
import { ensureProfile, getProfileOrNull } from '../../services/session';
import { useAuthStore } from '../../stores/authStore';
import { toastError, useUiStore } from '../../stores/uiStore';

const ERRORS: Record<string, string> = {
  'auth/invalid-credential': 'That email and password do not match.',
  'auth/invalid-email': 'That email address does not look right.',
  'auth/user-not-found': 'No account uses that email.',
  'auth/wrong-password': 'That password is not correct.',
  'auth/too-many-requests': 'Too many attempts. Wait a moment and try again.',
  'auth/popup-closed-by-user': 'The Google sign-in window closed before it finished.',
};

function friendly(error: unknown): string {
  const code = (error as { code?: string }).code ?? '';
  return ERRORS[code] ?? (error instanceof Error ? error.message : 'Something went wrong.');
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useUiStore((s) => s.toast);
  const setProfile = useAuthStore((s) => s.setProfile);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const afterSignIn = async () => {
    const profile = await getProfileOrNull();
    if (profile) setProfile(profile);
    navigate(profile ? ((location.state as { from?: string } | null)?.from ?? '/app') : '/welcome', {
      replace: true,
    });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await loginWithEmail(email, password);
      await afterSignIn();
    } catch (err) {
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setBusy(true);
    setError(null);
    try {
      await loginWithGoogle();
      await ensureProfile();
      toast('Welcome back.', 'success');
      await afterSignIn();
    } catch (err) {
      toastError(err);
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Open your journals"
      subtitle="Your pages are exactly where you left them."
      footer={
        <p>
          New here?{' '}
          <Link to="/signup" className="font-medium text-brown underline underline-offset-4">
            Start a journal
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Link to="/forgot-password" className="mb-1 text-[11px] text-muted hover:text-charcoal">
              Forgot it?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>

        {error ? (
          <p role="alert" className="rounded-folio border border-[#d9b3ac] bg-[#fbf0ee] px-3 py-2 text-sm text-[#8c352f]">
            {error}
          </p>
        ) : null}

        <Button type="submit" variant="primary" size="lg" loading={busy} className="w-full">
          Sign in
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-sand" />
        <span className="text-[11px] uppercase tracking-[0.16em] text-muted">or</span>
        <span className="h-px flex-1 bg-sand" />
      </div>

      <Button onClick={google} size="lg" className="w-full" disabled={busy}>
        Continue with Google
      </Button>
    </AuthLayout>
  );
}
