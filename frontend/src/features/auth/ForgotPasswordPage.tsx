import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { Button } from '../../components/ui/Button';
import { FieldLabel, Input } from '../../components/ui/Input';
import { requestPasswordReset } from '../../services/auth';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(
        (err as { code?: string }).code === 'auth/invalid-email'
          ? 'That email address does not look right.'
          : 'Could not send the reset email. Try again in a moment.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Password help"
      title="A new key"
      subtitle="We send a reset link to the email on your account."
      footer={
        <p>
          <Link to="/login" className="font-medium text-brown underline underline-offset-4">
            Back to sign in
          </Link>
        </p>
      }
    >
      {sent ? (
        <div className="rounded-folio border border-sage/40 bg-[#f3f5ef] p-5">
          <p className="text-sm leading-relaxed text-charcoal">
            If <span className="font-medium">{email}</span> has a Folio account, a reset link is on its
            way. Check the spam folder if it does not arrive.
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <FieldLabel htmlFor="reset-email">Email</FieldLabel>
            <Input
              id="reset-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          {error ? (
            <p role="alert" className="rounded-folio border border-[#d9b3ac] bg-[#fbf0ee] px-3 py-2 text-sm text-[#8c352f]">
              {error}
            </p>
          ) : null}
          <Button type="submit" variant="primary" size="lg" loading={busy} className="w-full">
            Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
