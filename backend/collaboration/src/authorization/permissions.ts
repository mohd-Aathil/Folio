import { readNotebookAccess, verifyIdToken } from '../authentication/verifyToken.js';
import { log } from '../env.js';

export interface NotebookSession {
  uid: string;
  notebookId: string;
  role: 'owner' | 'editor' | 'viewer';
  readOnly: boolean;
  displayName: string;
}

const DOCUMENT_NAME = /^notebook:([A-Za-z0-9_-]{1,80})$/;

export function notebookIdFromDocumentName(documentName: string): string {
  const match = DOCUMENT_NAME.exec(documentName);
  if (!match) throw new Error('Unknown document name');
  return match[1];
}

/**
 * Authoritative permission check for a WebSocket session.
 *
 * The document name is only a lookup key. Ownership and membership come from
 * Firestore, and a viewer is marked read-only so the server drops their updates.
 */
export async function authorizeSession(token: string, documentName: string): Promise<NotebookSession> {
  const user = await verifyIdToken(token);
  const notebookId = notebookIdFromDocumentName(documentName);
  const access = await readNotebookAccess(notebookId, token, user.uid);

  if (!access.exists) throw new Error('Notebook not found');

  if (access.ownerId === user.uid) {
    return {
      uid: user.uid,
      notebookId,
      role: 'owner',
      readOnly: false,
      displayName: user.name ?? 'Owner',
    };
  }

  if (!access.memberRole) throw new Error('Not a member of this notebook');

  const role = access.memberRole;
  if (role !== 'editor' && role !== 'viewer') throw new Error('Unknown role');

  log('session', user.uid, '->', notebookId, role);
  return {
    uid: user.uid,
    notebookId,
    role,
    readOnly: role === 'viewer',
    displayName: access.memberDisplayName ?? user.name ?? 'Reader',
  };
}
