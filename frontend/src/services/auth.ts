import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import type { AppUser } from '../types/models';
import { validateDisplayName, validateUsername } from '../utils/validation';

export class UsernameTakenError extends Error {
  constructor() {
    super('That username is already taken. Try another one.');
    this.name = 'UsernameTakenError';
  }
}

export interface RegisterInput {
  email: string;
  password: string;
  displayName: string;
  username: string;
}

/** Reserves a username and writes the profile in one atomic transaction. */
export async function reserveProfile(user: User, username: string, displayName: string): Promise<AppUser> {
  const uname = username.trim().toLowerCase();
  const nameIssue = validateDisplayName(displayName);
  const userIssue = validateUsername(uname);
  if (nameIssue) throw new Error(nameIssue);
  if (userIssue) throw new Error(userIssue);

  const profileRef = doc(db, 'users', user.uid);
  const indexRef = doc(db, 'usernameIndex', uname);

  await runTransaction(db, async (tx) => {
    const indexSnap = await tx.get(indexRef);
    if (indexSnap.exists()) {
      const owner = indexSnap.data().uid as string;
      if (owner !== user.uid) throw new UsernameTakenError();
    }
    // No email here: any signed-in user may read another profile document.
    tx.set(profileRef, {
      uid: user.uid,
      username: uname,
      displayName: displayName.trim(),
      avatarUrl: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    tx.set(indexRef, { uid: user.uid, username: uname, createdAt: serverTimestamp() });
  });

  return {
    uid: user.uid,
    username: uname,
    displayName: displayName.trim(),
    email: user.email ?? '',
    avatarUrl: null,
    createdAt: null,
    updatedAt: null,
  };
}

export async function registerAccount(input: RegisterInput): Promise<{ user: User; profile: AppUser }> {
  const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
  await updateProfile(cred.user, { displayName: input.displayName.trim() });

  // The account exists but the profile does not yet. If the username is taken
  // the app sends the user to the username step, so nothing is lost.
  const profile = await reserveProfile(cred.user, input.username, input.displayName);

  try {
    await sendEmailVerification(cred.user);
  } catch {
    // A failed verification mail must not block the first session.
  }
  return { user: cred.user, profile };
}

function usernameSeed(user: User): string {
  const base = (user.displayName || user.email?.split('@')[0] || 'reader')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 12);
  return `${base || 'reader'}${Math.floor(1000 + Math.random() * 9000)}`;
}

/** Creates a profile for accounts that arrive without one (Google sign-in). */
export async function ensureProfile(user: User): Promise<AppUser | null> {
  const profileRef = doc(db, 'users', user.uid);
  const existing = await getDoc(profileRef);
  if (existing.exists()) {
    return { ...(existing.data() as AppUser), uid: user.uid };
  }

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const username = usernameSeed(user);
    try {
      return await reserveProfile(user, username, user.displayName || 'New reader');
    } catch (error) {
      if (!(error instanceof UsernameTakenError)) throw error;
    }
  }
  return null;
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function loginWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function requestPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerification(): Promise<void> {
  if (auth.currentUser) await sendEmailVerification(auth.currentUser);
}

export async function logout(): Promise<void> {
  await signOut(auth);
}

export async function markProfileSeen(uid: string): Promise<void> {
  await setDoc(doc(db, 'users', uid), { updatedAt: serverTimestamp() }, { merge: true });
}
