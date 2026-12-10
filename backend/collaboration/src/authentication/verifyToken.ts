import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { config, log } from '../env.js';
import { verifyFirebaseIdToken } from './googleToken.js';
import { readAccessWithUserToken, type NotebookAccess } from './firestoreRest.js';

let started = false;

/** The Admin SDK is only started when a service account or emulator exists. */
export function initFirebase(): void {
  if (config.authMode === 'token') return;
  if (started || getApps().length > 0) {
    started = true;
    return;
  }
  initializeApp({
    projectId: config.projectId,
    ...(config.authMode === 'admin' ? { credential: applicationDefault() } : {}),
  });
  started = true;
  log('firebase admin ready', `(${config.authMode})`);
}

export function firestore() {
  initFirebase();
  return getFirestore();
}

export interface VerifiedUser {
  uid: string;
  email: string | null;
  name: string | null;
}

/** Verifies a Firebase Authentication ID token. Never trusts the client. */
export async function verifyIdToken(token: string): Promise<VerifiedUser> {
  if (!token) throw new Error('Missing authentication token');

  if (config.authMode === 'token') {
    return verifyFirebaseIdToken(token, config.projectId);
  }

  initFirebase();
  const decoded = await getAuth().verifyIdToken(token, true);
  return {
    uid: decoded.uid,
    email: decoded.email ?? null,
    name: (decoded.name as string | undefined) ?? null,
  };
}

/**
 * Reads what this user may do in a notebook.
 *
 * With a service account the Admin SDK reads the documents. Without one, the
 * user's own token reads them through the Firestore REST API, so the same
 * security rules apply.
 */
export async function readNotebookAccess(
  notebookId: string,
  token: string,
  uid: string,
): Promise<NotebookAccess> {
  if (config.authMode === 'token') {
    return readAccessWithUserToken(notebookId, token, uid);
  }

  initFirebase();
  const db = getFirestore();
  const notebook = await db.collection('notebooks').doc(notebookId).get();
  if (!notebook.exists) {
    return { exists: false, ownerId: null, memberRole: null, memberDisplayName: null };
  }

  const ownerId = (notebook.data()?.ownerId as string | undefined) ?? null;
  if (ownerId === uid) {
    return { exists: true, ownerId, memberRole: null, memberDisplayName: null };
  }

  const member = await db
    .collection('notebooks')
    .doc(notebookId)
    .collection('members')
    .doc(uid)
    .get();

  return {
    exists: true,
    ownerId,
    memberRole: (member.data()?.role as string | undefined) ?? null,
    memberDisplayName: (member.data()?.displayName as string | undefined) ?? null,
  };
}
