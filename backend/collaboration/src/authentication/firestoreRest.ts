import { config } from '../env.js';

/**
 * Firestore reads with the user's own ID token.
 *
 * The Firestore security rules are the authority: a member can read the
 * notebook and their own member document, a stranger cannot. This lets the
 * server run with no service account and no secret.
 */
const API = 'https://firestore.googleapis.com/v1';

interface FirestoreDocument {
  fields?: Record<string, { stringValue?: string } | undefined>;
}

export interface NotebookAccess {
  exists: boolean;
  ownerId: string | null;
  memberRole: string | null;
  memberDisplayName: string | null;
}

class AccessDenied extends Error {}

function documentUrl(path: string): string {
  return `${API}/projects/${config.projectId}/databases/(default)/documents/${path}`;
}

async function getDocument(path: string, idToken: string): Promise<FirestoreDocument | null> {
  const response = await fetch(documentUrl(path), {
    headers: { Authorization: `Bearer ${idToken}` },
  });

  if (response.status === 404) return null;
  if (response.status === 403) throw new AccessDenied('Read denied by security rules');
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Firestore read failed (${response.status}): ${body.slice(0, 200)}`);
  }
  return (await response.json()) as FirestoreDocument;
}

function textField(document: FirestoreDocument | null, name: string): string | null {
  return document?.fields?.[name]?.stringValue ?? null;
}

export async function readAccessWithUserToken(
  notebookId: string,
  idToken: string,
  uid: string,
): Promise<NotebookAccess> {
  const empty: NotebookAccess = {
    exists: false,
    ownerId: null,
    memberRole: null,
    memberDisplayName: null,
  };

  let notebook: FirestoreDocument | null;
  try {
    notebook = await getDocument(`notebooks/${notebookId}`, idToken);
  } catch (error) {
    // A denied read means the caller is not a member, so no role is granted.
    if (error instanceof AccessDenied) return { ...empty, exists: true };
    throw error;
  }
  if (!notebook) return empty;

  const ownerId = textField(notebook, 'ownerId');
  if (ownerId === uid) {
    return { exists: true, ownerId, memberRole: null, memberDisplayName: null };
  }

  let member: FirestoreDocument | null = null;
  try {
    member = await getDocument(`notebooks/${notebookId}/members/${uid}`, idToken);
  } catch (error) {
    if (!(error instanceof AccessDenied)) throw error;
  }

  return {
    exists: true,
    ownerId,
    memberRole: textField(member, 'role'),
    memberDisplayName: textField(member, 'displayName'),
  };
}
