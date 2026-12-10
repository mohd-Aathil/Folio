import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { Button } from '../../components/ui/Button';
import { FieldLabel, Input } from '../../components/ui/Input';
import { chooseUsername, getProfileOrNull, UsernameTakenError } from '../../services/session';
import { useAuthStore } from '../../stores/authStore';
import { validateDisplayName, validateUsername } from '../../utils/validation';

export function WelcomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as { usernameTaken?: boolean; displayName?: string } | null) ?? {};
  const firebaseUser = useAuthStore((s) => s.firebaseUser);
  const setProfile = useAuthStore((s) => s.setProfile);
  const status = useAuthStore((s) => s.status);

  const [displayName, setDisplayName] = useState(state.displayName ?? firebaseUser?.displayName ?? '');
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(
    state.usernameTaken ? 'That username was taken. Pick another one.' : null,
  );

  useEffect(() => {
    if (status === 'anonymous') navigate('/login', { replace: true });
  }, [status, navigate]);

  useEffect(() => {
    let cancelled = false;
    getProfileOrNull().then((profile) => {
      if (cancelled) return;
      if (profile) {
        setProfile(profile);
        navigate('/app', { replace: true });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [navigate, setProfile]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const issue = validateDisplayName(displayName) ?? validateUsername(username);
    if (issue) {
      setError(issue);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const profile = await chooseUsername(username, displayName);
      setProfile(profile);
      navigate('/app', { replace: true });
    } catch (err) {
      setError(
        err instanceof UsernameTakenError
          ? 'That username is already taken. Try another one.'
          : err instanceof Error
            ? err.message
            : 'Could not save your profile.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Almost there"
      title="Choose your name"
      subtitle="Your username is how people invite you to a shared notebook."
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <FieldLabel htmlFor="welcome-name">Display name</FieldLabel>
          <Input
            id="welcome-name"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Ava Bennett"
          />
        </div>
        <div>
          <FieldLabel htmlFor="welcome-username" hint="Lowercase letters, numbers, _">
            Username
          </FieldLabel>
          <Input
            id="welcome-username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase())}
            placeholder="ava_writes"
          />
        </div>

        {error ? (
          <p role="alert" className="rounded-folio border border-[#d9b3ac] bg-[#fbf0ee] px-3 py-2 text-sm text-[#8c352f]">
            {error}
          </p>
        ) : null}

        <Button type="submit" variant="primary" size="lg" loading={busy} className="w-full">
          Finish setting up
        </Button>
      </form>
    </AuthLayout>
  );
}
