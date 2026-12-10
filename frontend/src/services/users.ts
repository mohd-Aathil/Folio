import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { AppUser, UserPreferences } from '../types/models';

export const DEFAULT_PREFERENCES: UserPreferences = {
  defaultHandwritingFont: 'Caveat',
  paperTone: 'warm',
  defaultPageBackground: 'lined',
};

export async function getProfile(uid: string): Promise<AppUser | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return { ...(snap.data() as AppUser), uid };
}

export function watchProfile(uid: string, onChange: (user: AppUser | null) => void): () => void {
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => onChange(snap.exists() ? { ...(snap.data() as AppUser), uid } : null),
    () => onChange(null),
  );
}

export async function updateProfileFields(
  uid: string,
  patch: Partial<Pick<AppUser, 'displayName' | 'avatarUrl'>>,
): Promise<void> {
  await setDoc(doc(db, 'users', uid), { ...patch, updatedAt: serverTimestamp() }, { merge: true });
}

export function watchPreferences(uid: string, onChange: (prefs: UserPreferences) => void): () => void {
  return onSnapshot(
    doc(db, 'userPreferences', uid),
    (snap) => onChange({ ...DEFAULT_PREFERENCES, ...(snap.data() as Partial<UserPreferences>) }),
    () => onChange(DEFAULT_PREFERENCES),
  );
}

export async function savePreferences(uid: string, patch: Partial<UserPreferences>): Promise<void> {
  await setDoc(doc(db, 'userPreferences', uid), patch, { merge: true });
}

export async function findUserByUsername(username: string): Promise<AppUser | null> {
  const indexSnap = await getDoc(doc(db, 'usernameIndex', username.trim().toLowerCase()));
  if (!indexSnap.exists()) return null;
  const uid = indexSnap.data().uid as string;
  return getProfile(uid);
}
