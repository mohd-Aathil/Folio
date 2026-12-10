import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, KeyRound, MailCheck } from 'lucide-react';
import { deleteUser, sendEmailVerification, updateProfile as updateAuthProfile } from 'firebase/auth';
import { deleteDoc, doc } from 'firebase/firestore';
import { auth, db } from '../../services/firebase';
import { useAuthStore } from '../../stores/authStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { FieldLabel, Input, Select } from '../../components/ui/Input';
import { ConfirmDialog } from '../../components/modals/ConfirmDialog';
import { HANDWRITING_FONTS, PAGE_BACKGROUNDS } from '../../data/design';
import { updateProfileFields, savePreferences, watchPreferences } from '../../services/users';
import { uploadAvatar } from '../../services/storage';
import { deleteNotebook, watchOwnedNotebooks } from '../../services/notebooks';
import { requestPasswordReset, logout } from '../../services/auth';
import { toastError, useUiStore } from '../../stores/uiStore';
import { validateDisplayName } from '../../utils/validation';
import type { Notebook, UserPreferences } from '../../types/models';
import { DEFAULT_PREFERENCES } from '../../services/users';

export function ProfilePage() {
  const profile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);
  const firebaseUser = useAuthStore((s) => s.firebaseUser);
  const toast = useUiStore((s) => s.toast);
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [owned, setOwned] = useState<Notebook[]>([]);
  const [savingName, setSavingName] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile) setDisplayName(profile.displayName);
  }, [profile]);

  useEffect(() => {
    if (!profile) return;
    return watchPreferences(profile.uid, setPrefs);
  }, [profile]);

  useEffect(() => {
    if (!profile) return;
    return watchOwnedNotebooks(profile.uid, setOwned);
  }, [profile]);

  if (!profile) return null;

  const saveName = async () => {
    const issue = validateDisplayName(displayName);
    if (issue) {
      toast(issue, 'error');
      return;
    }
    setSavingName(true);
    try {
      await updateProfileFields(profile.uid, { displayName: displayName.trim() });
      if (auth.currentUser) await updateAuthProfile(auth.currentUser, { displayName: displayName.trim() });
      setProfile({ ...profile, displayName: displayName.trim() });
      toast('Name saved.', 'success');
    } catch (err) {
      toastError(err);
    } finally {
      setSavingName(false);
    }
  };

  const pickAvatar = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadAvatar(profile.uid, file);
      await updateProfileFields(profile.uid, { avatarUrl: url });
      setProfile({ ...profile, avatarUrl: url });
      toast('Photo updated.', 'success');
    } catch (err) {
      toastError(err);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const updatePrefs = async (patch: Partial<UserPreferences>) => {
    setPrefs((current) => ({ ...current, ...patch }));
    try {
      await savePreferences(profile.uid, patch);
    } catch (err) {
      toastError(err);
    }
  };

  const resendVerification = async () => {
    try {
      if (auth.currentUser) await sendEmailVerification(auth.currentUser);
      toast('Verification email sent.', 'success');
    } catch (err) {
      toastError(err);
    }
  };

  const sendReset = async () => {
    try {
      const address = firebaseUser?.email ?? profile.email;
      if (address) await requestPasswordReset(address);
      toast('Password reset link sent to your email.', 'success');
    } catch (err) {
      toastError(err);
    }
  };

  const deleteAccount = async () => {
    try {
      for (const nb of owned) await deleteNotebook(nb);
      await deleteDoc(doc(db, 'usernameIndex', profile.username)).catch(() => undefined);
      await deleteDoc(doc(db, 'userPreferences', profile.uid)).catch(() => undefined);
      await deleteDoc(doc(db, 'users', profile.uid)).catch(() => undefined);
      if (auth.currentUser) await deleteUser(auth.currentUser);
      toast('Your account is closed.', 'success');
      navigate('/');
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === 'auth/requires-recent-login') {
        toast('Please sign in again, then close the account.', 'error');
        await logout();
        navigate('/login');
        return;
      }
      toastError(err);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-5 pb-24 pt-10 sm:px-8">
      <p className="text-[11px] uppercase tracking-[0.2em] text-rose">You</p>
      <h1 className="mt-1 text-[34px] leading-tight text-charcoal">Your corner of Folio</h1>
      <p className="mt-1.5 text-sm text-muted">A photo, a name, and how your pages should feel.</p>

      <section className="mt-8 rounded-2xl border border-sand bg-cream p-6 shadow-soft">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative">
            <Avatar name={profile.displayName} src={profile.avatarUrl} size={76} />
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              aria-label="Change profile photo"
              className="absolute -bottom-1 -right-1 rounded-full border border-sand bg-cream p-1.5 text-muted shadow-soft hover:text-charcoal"
            >
              <Camera size={13} />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => pickAvatar(e.target.files?.[0])}
            />
          </div>
          <div className="flex-1">
            <FieldLabel htmlFor="profile-name">Display name</FieldLabel>
            <div className="flex gap-2">
              <Input
                id="profile-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={60}
              />
              <Button onClick={saveName} loading={savingName} variant="primary">
                Save
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted">
              Username <span className="font-mono text-charcoal">@{profile.username}</span> is permanent.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-5 rounded-2xl border border-sand bg-cream p-6 shadow-soft">
        <h2 className="text-lg text-charcoal">Account</h2>
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-folio border border-sand/80 bg-ivory/60 px-3 py-2.5">
            <div>
              <p className="text-sm text-charcoal">{firebaseUser?.email ?? profile.email ?? 'Signed in'}</p>
              <p className="text-[11px] text-muted">
                {firebaseUser?.emailVerified ? 'Email verified' : 'Email not verified yet'}
              </p>
            </div>
            {!firebaseUser?.emailVerified ? (
              <Button size="sm" icon={<MailCheck size={14} />} onClick={resendVerification}>
                Verify email
              </Button>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-folio border border-sand/80 bg-ivory/60 px-3 py-2.5">
            <div>
              <p className="text-sm text-charcoal">Password</p>
              <p className="text-[11px] text-muted">We send a secure link to your email.</p>
            </div>
            <Button size="sm" icon={<KeyRound size={14} />} onClick={sendReset}>
              Send reset link
            </Button>
          </div>
        </div>
      </section>

      <section className="mt-5 rounded-2xl border border-sand bg-cream p-6 shadow-soft">
        <h2 className="text-lg text-charcoal">How your pages feel</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="pref-font">Default handwriting</FieldLabel>
            <Select
              id="pref-font"
              value={prefs.defaultHandwritingFont}
              onChange={(e) => updatePrefs({ defaultHandwritingFont: e.target.value })}
            >
              {HANDWRITING_FONTS.map((font) => (
                <option key={font.id} value={font.family}>
                  {font.label} — {font.category}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="pref-paper">Default paper</FieldLabel>
            <Select
              id="pref-paper"
              value={prefs.defaultPageBackground}
              onChange={(e) =>
                updatePrefs({ defaultPageBackground: e.target.value as UserPreferences['defaultPageBackground'] })
              }
            >
              {PAGE_BACKGROUNDS.map((bg) => (
                <option key={bg.id} value={bg.id}>
                  {bg.label}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div className="mt-4">
          <FieldLabel>Desk tone</FieldLabel>
          <div className="flex gap-2">
            {(['warm', 'soft'] as const).map((tone) => (
              <button
                key={tone}
                onClick={() => {
                  updatePrefs({ paperTone: tone });
                  document.documentElement.style.setProperty(
                    '--folio-ivory',
                    tone === 'warm' ? '#F5EFE5' : '#F2F1EA',
                  );
                  document.body.style.backgroundColor = tone === 'warm' ? '#F5EFE5' : '#F2F1EA';
                }}
                className={`rounded-folio border px-3 py-2 text-sm capitalize ${
                  prefs.paperTone === tone ? 'border-brown bg-beige text-charcoal' : 'border-sand bg-ivory text-muted'
                }`}
              >
                {tone}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-5 rounded-2xl border border-[#d9b3ac] bg-[#fbf6f3] p-6">
        <h2 className="text-lg text-charcoal">Close your account</h2>
        <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-muted">
          This deletes your profile, your notebooks and the pages inside them. Shared members lose
          access at once. This cannot be undone.
        </p>
        <Button variant="danger" size="sm" className="mt-4" onClick={() => setDeleteOpen(true)}>
          Delete my account
        </Button>
      </section>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete your account?"
        description={
          <span>
            {owned.length} notebook{owned.length === 1 ? '' : 's'} and every page in them will be
            removed. Type DELETE to confirm.
          </span>
        }
        confirmLabel="Delete account"
        tone="danger"
        requireText="DELETE"
        onConfirm={deleteAccount}
        onClose={() => setDeleteOpen(false)}
      />
    </div>
  );
}
