import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { Button } from '../../components/ui/Button';
import { FieldLabel, Input } from '../../components/ui/Input';
import { UsernameTakenError, registerAccount } from '../../services/auth';
import { useAuthStore } from '../../stores/authStore';
import { validateDisplayName, validatePassword, validateUsername } from '../../utils/validation';

const ERRORS: Record<string, string> = {
  'auth/email-already-in-use': 'An account already uses that email. Sign in instead.',
  'auth/invalid-email': 'That email address does not look right.',
  'auth/weak-password': 'Use at least 8 characters.',
  'auth/operation-not-allowed': 'Email sign-up is turned off for this project.',
};

export function SignupPage() {
  const navigate = useNavigate();
  const setProfile = useAuthStore((s) => s.setProfile);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const issue = validateDisplayName(displayName) ?? validateUsername(username) ?? validatePassword(password);
    if (issue) {
      setError(issue);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const { profile } = await registerAccount({
        email,
        password,
        displayName,
        username,
      });
      setProfile(profile);
      navigate('/app', { replace: true });
    } catch (err) {
      if (err instanceof UsernameTakenError) {
        // The account was created, so finish the setup on the username step.
        navigate('/welcome', { replace: true, state: { usernameTaken: true, displayName } });
        return;
      }
      const code = (err as { code?: string }).code ?? '';
      setError(ERRORS[code] ?? (err instanceof Error ? err.message : 'Could not create the account.'));
      setProfile(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="A new notebook"
      title="Start your Folio"
      subtitle="One account holds every journal you keep."
      footer={
        <p>
          Already have one?{' '}
          <Link to="/login" className="font-medium text-brown underline underline-offset-4">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <FieldLabel htmlFor="name">Display name</FieldLabel>
          <Input
            id="name"
            required
            autoComplete="name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Ava Bennett"
          />
        </div>
        <div>
          <FieldLabel htmlFor="username" hint="Unique, lowercase">
            Username
          </FieldLabel>
          <Input
            id="username"
            required
            value={username}
            autoComplete="username"
            onChange={(e) => setUsername(e.target.value.toLowerCase())}
            placeholder="ava_writes"
          />
        </div>
        <div>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div>
          <FieldLabel htmlFor="password" hint="8 characters or more">
            Password
          </FieldLabel>
          <Input
            id="password"
            type="password"
            required
            autoComplete="new-password"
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
          Create my Folio
        </Button>
        <p className="text-center text-[11px] leading-relaxed text-muted">
          Your journals are private until you choose to share them.
        </p>
      </form>
    </AuthLayout>
  );
}
