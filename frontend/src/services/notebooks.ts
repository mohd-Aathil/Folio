import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import type {
  AccessRequest,
  Notebook,
  NotebookIdCard,
  NotebookSettings,
  NotebookSharing,
  Page,
  PageBackground,
  SharedNotebookRef,
} from '../types/models';
import { createId, generateNotebookPublicId, isValidNotebookId, normalizeNotebookId } from '../utils/ids';

/* ------------------------------------------------------------------ */
/* Converters                                                          */
/* ------------------------------------------------------------------ */

function asNotebook(id: string, data: Record<string, unknown>): Notebook {
  return {
    id,
    publicId: (data.publicId as string) ?? '',
    title: (data.title as string) ?? 'Untitled notebook',
    description: (data.description as string) ?? '',
    coverId: (data.coverId as string) ?? 'olive-linen',
    themeId: (data.themeId as string) ?? 'morning-milk',
    ownerId: (data.ownerId as string) ?? '',
    pageCount: (data.pageCount as number) ?? 1,
    excerpt: (data.excerpt as string) ?? '',
    createdAt: (data.createdAt as Notebook['createdAt']) ?? null,
    updatedAt: (data.updatedAt as Notebook['updatedAt']) ?? null,
    lastActivityAt: (data.lastActivityAt as Notebook['lastActivityAt']) ?? null,
    sharing: (data.sharing as NotebookSharing) ?? { enabled: false, policy: 'invite', defaultRole: 'viewer' },
    settings:
      (data.settings as NotebookSettings) ?? {
        defaultFont: 'Caveat',
        editorCanAddPages: true,
        editorCanDeletePages: false,
      },
  };
}

function asPage(notebookId: string, id: string, data: Record<string, unknown>): Page {
  return {
    id,
    notebookId,
    index: (data.index as number) ?? 0,
    title: (data.title as string) ?? '',
    background: (data.background as PageBackground) ?? 'lined',
    updatedAt: (data.updatedAt as Page['updatedAt']) ?? null,
    updatedBy: (data.updatedBy as string) ?? null,
  };
}

/* ------------------------------------------------------------------ */
/* Notebook IDs                                                        */
/* ------------------------------------------------------------------ */

export async function isNotebookIdAvailable(publicId: string): Promise<boolean> {
  const normalised = normalizeNotebookId(publicId);
  if (!isValidNotebookId(normalised)) return false;
  const snap = await getDoc(doc(db, 'notebookIds', normalised));
  return !snap.exists();
}

export async function lookupNotebookId(publicId: string): Promise<NotebookIdCard | null> {
  const normalised = normalizeNotebookId(publicId);
  if (!normalised) return null;
  const snap = await getDoc(doc(db, 'notebookIds', normalised));
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    notebookId: data.notebookId as string,
    ownerId: data.ownerId as string,
    title: (data.title as string) ?? '',
    coverId: (data.coverId as string) ?? 'olive-linen',
    themeId: (data.themeId as string) ?? 'morning-milk',
    ownerDisplayName: (data.ownerDisplayName as string) ?? '',
    sharingEnabled: Boolean(data.sharingEnabled),
    policy: (data.policy as NotebookIdCard['policy']) ?? 'invite',
    updatedAt: (data.updatedAt as NotebookIdCard['updatedAt']) ?? null,
  };
}

/** Keeps the public registry card in sync with notebook settings. */
export async function syncNotebookIdCard(notebook: Notebook, ownerDisplayName: string): Promise<void> {
  const shared = notebook.sharing.enabled;
  await setDoc(
    doc(db, 'notebookIds', notebook.publicId),
    {
      notebookId: notebook.id,
      ownerId: notebook.ownerId,
      coverId: notebook.coverId,
      themeId: notebook.themeId,
      sharingEnabled: shared,
      policy: notebook.sharing.policy,
      // A private notebook never publishes its title or the owner's name
      // through the registry. Anyone signed in can read these cards.
      title: shared ? notebook.title : '',
      ownerDisplayName: shared ? ownerDisplayName : '',
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

/* ------------------------------------------------------------------ */
/* Notebook creation                                                   */
/* ------------------------------------------------------------------ */

export interface CreateNotebookInput {
  title: string;
  description: string;
  publicId?: string;
  coverId: string;
  themeId: string;
  background: PageBackground;
  defaultFont: string;
  ownerId: string;
  ownerDisplayName: string;
  ownerUsername: string;
  ownerAvatarUrl: string | null;
}

export interface CreatedNotebook {
  notebook: Notebook;
  firstPage: Page;
}

export async function createNotebook(input: CreateNotebookInput): Promise<CreatedNotebook> {
  const publicId = normalizeNotebookId(input.publicId || generateNotebookPublicId());
  if (!isValidNotebookId(publicId)) {
    throw new Error('Use FOLIO-SOMENAME (4–24 characters, A–Z, 0–9 and dashes) or a generated FOL-XXXX-1234 ID.');
  }

  const notebookRef = doc(collection(db, 'notebooks'));
  const notebookId = notebookRef.id;
  const registryRef = doc(db, 'notebookIds', publicId);

  await runTransaction(db, async (tx) => {
    const existing = await tx.get(registryRef);
    if (existing.exists()) throw new Error('That notebook ID is already in use. Pick another one.');
    tx.set(registryRef, {
      notebookId,
      ownerId: input.ownerId,
      // The card stays anonymous while the notebook is private.
      ownerDisplayName: '',
      coverId: input.coverId,
      themeId: input.themeId,
      sharingEnabled: false,
      policy: 'invite',
      title: '',
      updatedAt: serverTimestamp(),
    });
  });

  const pagesRef = collection(db, 'notebooks', notebookId, 'pages');
  const pageRef = doc(pagesRef);

  try {
    // Sequential writes keep security rules simple: each doc is validated
    // against the state that the previous write committed.
    await setDoc(notebookRef, {
      publicId,
      title: input.title.trim(),
      description: input.description.trim(),
      coverId: input.coverId,
      themeId: input.themeId,
      ownerId: input.ownerId,
      pageCount: 1,
      excerpt: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastActivityAt: serverTimestamp(),
      sharing: { enabled: false, policy: 'invite', defaultRole: 'viewer' },
      settings: {
        defaultFont: input.defaultFont,
        editorCanAddPages: true,
        editorCanDeletePages: false,
      },
    });

    await setDoc(doc(db, 'notebooks', notebookId, 'members', input.ownerId), {
      uid: input.ownerId,
      role: 'owner',
      displayName: input.ownerDisplayName,
      username: input.ownerUsername,
      avatarUrl: input.ownerAvatarUrl,
      addedAt: serverTimestamp(),
      addedBy: input.ownerId,
    });

    await setDoc(pageRef, {
      notebookId,
      index: 0,
      title: 'First page',
      background: input.background,
      updatedAt: serverTimestamp(),
      updatedBy: input.ownerId,
    });

    await logActivity(notebookId, {
      type: 'notebook.created',
      actorId: input.ownerId,
      actorName: input.ownerDisplayName,
      detail: `Created notebook ${publicId}.`,
    });
  } catch (error) {
    // Leave no half-made notebook behind.
    await deleteDoc(registryRef).catch(() => undefined);
    await deleteDoc(notebookRef).catch(() => undefined);
    throw error;
  }

  const now = null;
  return {
    notebook: {
      id: notebookId,
      publicId,
      title: input.title.trim(),
      description: input.description.trim(),
      coverId: input.coverId,
      themeId: input.themeId,
      ownerId: input.ownerId,
      pageCount: 1,
      excerpt: '',
      createdAt: now,
      updatedAt: now,
      lastActivityAt: now,
      sharing: { enabled: false, policy: 'invite', defaultRole: 'viewer' },
      settings: {
        defaultFont: input.defaultFont,
        editorCanAddPages: true,
        editorCanDeletePages: false,
      },
    },
    firstPage: {
      id: pageRef.id,
      notebookId,
      index: 0,
      title: 'First page',
      background: input.background,
      updatedAt: null,
      updatedBy: input.ownerId,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Reads                                                               */
/* ------------------------------------------------------------------ */

export async function getNotebook(notebookId: string): Promise<Notebook | null> {
  const snap = await getDoc(doc(db, 'notebooks', notebookId));
  return snap.exists() ? asNotebook(snap.id, snap.data()) : null;
}

export function watchNotebook(notebookId: string, onChange: (nb: Notebook | null) => void): Unsubscribe {
  return onSnapshot(
    doc(db, 'notebooks', notebookId),
    (snap) => onChange(snap.exists() ? asNotebook(snap.id, snap.data()) : null),
    (error) => {
      console.warn('watchNotebook failed', error.code);
      onChange(null);
    },
  );
}

export function watchOwnedNotebooks(uid: string, onChange: (nbs: Notebook[]) => void): Unsubscribe {
  const q = query(collection(db, 'notebooks'), where('ownerId', '==', uid), orderBy('updatedAt', 'desc'), limit(60));
  return onSnapshot(
    q,
    (snap) => onChange(snap.docs.map((d) => asNotebook(d.id, d.data()))),
    (error) => {
      console.warn('watchOwnedNotebooks failed', error.code, error.message);
      onChange([]);
    },
  );
}

export function watchSharedNotebooks(uid: string, onChange: (nbs: SharedNotebookRef[]) => void): Unsubscribe {
  const q = query(collection(db, 'users', uid, 'shared'), orderBy('updatedAt', 'desc'), limit(60));
  return onSnapshot(
    q,
    (snap) =>
      onChange(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            notebookId: (data.notebookId as string) ?? d.id,
            title: (data.title as string) ?? 'Shared notebook',
            coverId: (data.coverId as string) ?? 'olive-linen',
            themeId: (data.themeId as string) ?? 'morning-milk',
            ownerId: (data.ownerId as string) ?? '',
            ownerDisplayName: (data.ownerDisplayName as string) ?? '',
            role: (data.role as SharedNotebookRef['role']) ?? 'viewer',
            updatedAt: (data.updatedAt as SharedNotebookRef['updatedAt']) ?? null,
          };
        }),
      ),
    (error) => {
      console.warn('watchSharedNotebooks failed', error.code);
      onChange([]);
    },
  );
}

export function watchFavorites(
  uid: string,
  onChange: (ids: { notebookId: string; addedAt: unknown }[]) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, 'users', uid, 'favorites'),
    (snap) => onChange(snap.docs.map((d) => ({ notebookId: d.id, addedAt: d.data().addedAt }))),
    () => onChange([]),
  );
}

export async function toggleFavorite(uid: string, notebookId: string, on: boolean): Promise<void> {
  const ref = doc(db, 'users', uid, 'favorites', notebookId);
  if (on) await setDoc(ref, { notebookId, addedAt: serverTimestamp() });
  else await deleteDoc(ref);
}

/* ------------------------------------------------------------------ */
/* Pages                                                               */
/* ------------------------------------------------------------------ */

export function watchPages(notebookId: string, onChange: (pages: Page[]) => void): Unsubscribe {
  const q = query(collection(db, 'notebooks', notebookId, 'pages'), orderBy('index', 'asc'));
  return onSnapshot(
    q,
    (snap) => onChange(snap.docs.map((d) => asPage(notebookId, d.id, d.data()))),
    (error) => {
      console.warn('watchPages failed', error.code);
      onChange([]);
    },
  );
}

async function nextPageIndex(notebookId: string): Promise<number> {
  const snap = await getDocs(collection(db, 'notebooks', notebookId, 'pages'));
  // Deletes can leave gaps, so the next free position is one past the highest index.
  return snap.docs.reduce((max, d) => Math.max(max, Number(d.data().index) || 0), -1) + 1;
}

export async function addPage(
  notebookId: string,
  uid: string,
  options: { title?: string; background: PageBackground },
): Promise<Page> {
  const existing = await getDocs(collection(db, 'notebooks', notebookId, 'pages'));
  const index = await nextPageIndex(notebookId);
  const title = options.title ?? `Page ${existing.size + 1}`;
  const ref = doc(collection(db, 'notebooks', notebookId, 'pages'));
  await setDoc(ref, {
    notebookId,
    index,
    title,
    background: options.background,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });
  await updateDoc(doc(db, 'notebooks', notebookId), {
    pageCount: existing.size + 1,
    updatedAt: serverTimestamp(),
    lastActivityAt: serverTimestamp(),
  });
  return {
    id: ref.id,
    notebookId,
    index,
    title,
    background: options.background,
    updatedAt: null,
    updatedBy: uid,
  };
}

export async function duplicatePage(
  notebookId: string,
  source: Page,
  uid: string,
): Promise<Page> {
  const existing = await getDocs(collection(db, 'notebooks', notebookId, 'pages'));
  const index = await nextPageIndex(notebookId);
  const ref = doc(collection(db, 'notebooks', notebookId, 'pages'));
  await setDoc(ref, {
    notebookId,
    index,
    title: source.title ? `${source.title} (copy)` : `Page ${existing.size + 1}`,
    background: source.background,
    duplicateOf: source.id,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });
  await updateDoc(doc(db, 'notebooks', notebookId), {
    pageCount: existing.size + 1,
    updatedAt: serverTimestamp(),
  });
  return { ...source, id: ref.id, index, updatedAt: null };
}

export async function updatePageMeta(page: Page, patch: Partial<Pick<Page, 'title' | 'background'>>): Promise<void> {
  await updateDoc(doc(db, 'notebooks', page.notebookId, 'pages', page.id), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

export async function deletePage(page: Page): Promise<void> {
  await deleteDoc(doc(db, 'notebooks', page.notebookId, 'pages', page.id));

  // Close the gap the removal left so page order and numbering stay stable.
  const snap = await getDocs(query(collection(db, 'notebooks', page.notebookId, 'pages'), orderBy('index', 'asc')));
  const batch = writeBatch(db);
  snap.docs.forEach((entry, position) => {
    if ((entry.data().index as number) !== position) batch.update(entry.ref, { index: position });
  });
  batch.update(doc(db, 'notebooks', page.notebookId), {
    pageCount: snap.size,
    updatedAt: serverTimestamp(),
    lastActivityAt: serverTimestamp(),
  });
  await batch.commit();
}

export async function reorderPages(notebookId: string, pages: Page[]): Promise<void> {
  const batch = writeBatch(db);
  pages.forEach((page, position) => {
    batch.update(doc(db, 'notebooks', notebookId, 'pages', page.id), { index: position });
  });
  batch.update(doc(db, 'notebooks', notebookId), {
    pageCount: pages.length,
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

/* ------------------------------------------------------------------ */
/* Notebook settings                                                   */
/* ------------------------------------------------------------------ */

export async function updateNotebook(nb: Notebook, patch: Partial<Notebook>): Promise<void> {
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.title !== undefined) clean.title = patch.title.trim();
  if (patch.description !== undefined) clean.description = patch.description.trim();
  if (patch.coverId !== undefined) clean.coverId = patch.coverId;
  if (patch.themeId !== undefined) clean.themeId = patch.themeId;
  if (patch.sharing !== undefined) clean.sharing = patch.sharing;
  if (patch.settings !== undefined) clean.settings = patch.settings;
  await updateDoc(doc(db, 'notebooks', nb.id), clean as unknown as { updatedAt: unknown });
}

/** Editors may only touch the excerpt, which powers dashboard previews. */
export async function saveExcerpt(nb: Notebook, excerpt: string): Promise<void> {
  await updateDoc(doc(db, 'notebooks', nb.id), {
    excerpt: excerpt.slice(0, 220),
    updatedAt: serverTimestamp(),
    lastActivityAt: serverTimestamp(),
  });
}

export async function deleteNotebook(nb: Notebook): Promise<void> {
  const [pagesSnap, membersSnap, requestsSnap, activitySnap] = await Promise.all([
    getDocs(collection(db, 'notebooks', nb.id, 'pages')),
    getDocs(collection(db, 'notebooks', nb.id, 'members')),
    getDocs(collection(db, 'notebooks', nb.id, 'accessRequests')),
    getDocs(collection(db, 'notebooks', nb.id, 'activity')),
  ]);

  const batch = writeBatch(db);
  pagesSnap.docs.forEach((d) => batch.delete(d.ref));
  membersSnap.docs.forEach((d) => batch.delete(d.ref));
  requestsSnap.docs.forEach((d) => batch.delete(d.ref));
  activitySnap.docs.forEach((d) => batch.delete(d.ref));
  batch.delete(doc(db, 'notebooks', nb.id, 'collab', 'main'));
  batch.delete(doc(db, 'notebooks', nb.id));
  batch.delete(doc(db, 'notebookIds', nb.publicId));

  // Remove the shared-dashboard pointers so the notebook vanishes for members.
  membersSnap.docs
    .filter((d) => d.id !== nb.ownerId)
    .forEach((d) => batch.delete(doc(db, 'users', d.id, 'shared', nb.id)));

  await batch.commit();
}

/* ------------------------------------------------------------------ */
/* Audit                                                               */
/* ------------------------------------------------------------------ */

export async function logActivity(
  notebookId: string,
  event: { type: string; actorId: string; actorName: string; detail: string },
): Promise<void> {
  try {
    const ref = doc(collection(db, 'notebooks', notebookId, 'activity'));
    await setDoc(ref, { ...event, at: serverTimestamp() });
  } catch {
    // Audit logging must never break the user flow.
  }
}

export async function listActivity(notebookId: string, max = 25): Promise<{ id: string; data: Record<string, unknown> }[]> {
  const snap = await getDocs(query(collection(db, 'notebooks', notebookId, 'activity'), orderBy('at', 'desc'), limit(max)));
  return snap.docs.map((d) => ({ id: d.id, data: d.data() }));
}

export async function listAccessRequests(notebookId: string): Promise<AccessRequest[]> {
  const snap = await getDocs(collection(db, 'notebooks', notebookId, 'accessRequests'));
  return snap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<AccessRequest, 'uid'>) }));
}

export { createId };
