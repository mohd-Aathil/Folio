import { useEffect, type ReactNode } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/firebase';
import { getProfile, watchProfile } from '../services/users';
import { useAuthStore } from '../stores/authStore';
import { ToastHost } from '../components/ui/ToastHost';

function AuthBootstrap({ children }: { children: ReactNode }) {
  const setStatus = useAuthStore((s) => s.setStatus);
  const setFirebaseUser = useAuthStore((s) => s.setFirebaseUser);
  const setProfile = useAuthStore((s) => s.setProfile);
  const setProfileLoaded = useAuthStore((s) => s.setProfileLoaded);
  const reset = useAuthStore((s) => s.reset);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        reset();
        return;
      }
      setFirebaseUser(user);
      setStatus('signedIn');
      setProfileLoaded(false);
      const profile = await getProfile(user.uid).catch(() => null);
      setProfile(profile);
    });
    return unsubscribe;
  }, [setProfile, setProfileLoaded, setFirebaseUser, setStatus, reset]);

  const uid = useAuthStore((s) => s.firebaseUser?.uid);
  const hasProfile = useAuthStore((s) => Boolean(s.profile));

  // Keep the header avatar and name fresh when the profile changes elsewhere.
  useEffect(() => {
    if (!uid || !hasProfile) return;
    return watchProfile(uid, (profile) => {
      if (profile) setProfile(profile);
    });
  }, [uid, hasProfile, setProfile]);

  return <>{children}</>;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthBootstrap>
      {children}
      <ToastHost />
    </AuthBootstrap>
  );
}
