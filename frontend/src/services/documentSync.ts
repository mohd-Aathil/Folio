import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import * as Y from 'yjs';
import { db } from './firebase';

/**
 * Durable backup of the whole Yjs notebook document in Firestore.
 *
 * The Hocuspocus server gives live sync between open browsers, but a free
 * Render service has no permanent disk. This snapshot keeps the pages in
 * Firestore, so a server restart cannot erase them.
 */
export const CLOUD_ORIGIN = 'folio-cloud';

/** Firestore documents have a 1 MiB limit; base64 adds about a third. */
export const MAX_SNAPSHOT_CHARS = 850_000;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(text: string): Uint8Array {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function snapshotRef(notebookId: string) {
  return doc(db, 'notebooks', notebookId, 'collab', 'main');
}

export async function loadSnapshot(notebookId: string): Promise<Uint8Array | null> {
  const snap = await getDoc(snapshotRef(notebookId));
  if (!snap.exists()) return null;
  const data = snap.data().data;
  if (typeof data !== 'string' || !data) return null;
  return base64ToBytes(data);
}

/** Merges the stored cloud copy into a local document, when there is one. */
export async function applyCloudSnapshot(doc_: Y.Doc, notebookId: string): Promise<boolean> {
  const bytes = await loadSnapshot(notebookId);
  if (!bytes) return false;
  Y.applyUpdate(doc_, bytes, CLOUD_ORIGIN);
  return true;
}

export async function saveSnapshot(doc_: Y.Doc, notebookId: string, uid: string): Promise<void> {
  // Merge the current cloud copy first, so an edit from another device that
  // this browser has not seen yet is kept instead of overwritten.
  const remote = await loadSnapshot(notebookId).catch(() => null);
  if (remote) Y.applyUpdate(doc_, remote, CLOUD_ORIGIN);

  const encoded = bytesToBase64(Y.encodeStateAsUpdate(doc_));
  if (encoded.length > MAX_SNAPSHOT_CHARS) {
    throw new Error('This notebook is too large for the cloud backup.');
  }
  await setDoc(snapshotRef(notebookId), {
    data: encoded,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  });
}
