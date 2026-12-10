import { auth } from './firebase';
import {
  ensureProfile as ensureProfileForUser,
  reserveProfile,
  UsernameTakenError,
} from './auth';
import { getProfile } from './users';
import type { AppUser } from '../types/models';

export async function getProfileOrNull(): Promise<AppUser | null> {
  const user = auth.currentUser;
  if (!user) return null;
  return getProfile(user.uid);
}

/** Gives Google accounts a profile with a generated username. */
export async function ensureProfile(): Promise<AppUser | null> {
  const user = auth.currentUser;
  if (!user) return null;
  return ensureProfileForUser(user);
}

export async function chooseUsername(username: string, displayName: string): Promise<AppUser> {
  const user = auth.currentUser;
  if (!user) throw new Error('You are not signed in.');
  return reserveProfile(user, username, displayName);
}

export { UsernameTakenError };
