import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { findUserByUsername } from './users';
import { logActivity, syncNotebookIdCard, updateNotebook } from './notebooks';
import type {
  AccessRequest,
  ActivityEvent,
  AppUser,
  Member,
  Notebook,
  NotebookIdCard,
  NotebookRole,
  NotebookSharing,
} from '../types/models';

const MEMBER_ROLES: Exclude<NotebookRole, 'owner'>[] = ['editor', 'viewer'];

/* ------------------------------------------------------------------ */
/* Members                                                             */
/* ------------------------------------------------------------------ */

export function watchMembers(notebookId: string, onChange: (members: Member[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'notebooks', notebookId, 'members'), orderBy('addedAt', 'asc')),
    (snap) =>
      onChange(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: (data.uid as string) ?? d.id,
            role: (data.role as NotebookRole) ?? 'viewer',
            displayName: (data.displayName as string) ?? 'Reader',
            username: (data.username as string) ?? '',
            email: (data.email as string) ?? undefined,
            avatarUrl: (data.avatarUrl as string | null) ?? null,
            addedAt: (data.addedAt as Member['addedAt']) ?? null,
            addedBy: (data.addedBy as string | null) ?? null,
          };
        }),
      ),
    (error) => {
      console.warn('watchMembers failed', error.code);
      onChange([]);
    },
  );
}

async function writeSharedCard(
  notebook: Notebook,
  memberUid: string,
  role: NotebookRole,
  ownerDisplayName: string,
): Promise<void> {
  await setDoc(doc(db, 'users', memberUid, 'shared', notebook.id), {
    notebookId: notebook.id,
    title: notebook.title,
    coverId: notebook.coverId,
    themeId: notebook.themeId,
    ownerId: notebook.ownerId,
    ownerDisplayName,
    role,
    updatedAt: serverTimestamp(),
  });
}

export async function inviteByUsername(
  notebook: Notebook,
  actor: AppUser,
  username: string,
  role: Exclude<NotebookRole, 'owner'>,
): Promise<Member> {
  if (notebook.ownerId !== actor.uid) throw new Error('Only the owner can invite people.');
  if (!MEMBER_ROLES.includes(role)) throw new Error('Choose editor or viewer.');

  const target = await findUserByUsername(username);
  if (!target) throw new Error('No reader with that username.');
  if (target.uid === notebook.ownerId) throw new Error('You already own this notebook.');

  const member: Member = {
    uid: target.uid,
    role,
    displayName: target.displayName,
    username: target.username,
    avatarUrl: target.avatarUrl,
    addedAt: null,
    addedBy: actor.uid,
  };

  await setDoc(doc(db, 'notebooks', notebook.id, 'members', target.uid), {
    uid: target.uid,
    role,
    displayName: target.displayName,
    username: target.username,
    avatarUrl: target.avatarUrl,
    addedAt: serverTimestamp(),
    addedBy: actor.uid,
  });

  await setDoc(doc(db, 'notebooks', notebook.id, 'invitations', target.uid), {
    uid: target.uid,
    role,
    invitedBy: actor.uid,
    invitedByName: actor.displayName,
    status: 'accepted',
    invitedAt: serverTimestamp(),
  });

  await writeSharedCard(notebook, target.uid, role, actor.displayName);

  // A pending access request from the same reader is resolved by the invite.
  await updateDoc(doc(db, 'notebooks', notebook.id, 'accessRequests', target.uid), {
    status: 'approved',
    decidedAt: serverTimestamp(),
  }).catch(() => undefined);

  await logActivity(notebook.id, {
    type: 'member.added',
    actorId: actor.uid,
    actorName: actor.displayName,
    detail: `Invited @${target.username} as ${role}.`,
  });

  return member;
}

export async function changeMemberRole(
  notebook: Notebook,
  actor: AppUser,
  member: Member,
  role: Exclude<NotebookRole, 'owner'>,
): Promise<void> {
  if (notebook.ownerId !== actor.uid) throw new Error('Only the owner can change roles.');
  if (member.role === 'owner') throw new Error('The owner role cannot be changed.');

  await updateDoc(doc(db, 'notebooks', notebook.id, 'members', member.uid), { role });
  await writeSharedCard(notebook, member.uid, role, actor.displayName);
  await logActivity(notebook.id, {
    type: 'member.role_changed',
    actorId: actor.uid,
    actorName: actor.displayName,
    detail: `Changed @${member.username} to ${role}.`,
  });
}

export async function removeMember(
  notebook: Notebook,
  actor: AppUser,
  member: Member,
): Promise<void> {
  if (notebook.ownerId !== actor.uid) throw new Error('Only the owner can remove people.');
  if (member.role === 'owner') throw new Error('The owner cannot be removed.');

  await deleteDoc(doc(db, 'notebooks', notebook.id, 'members', member.uid));
  await deleteDoc(doc(db, 'users', member.uid, 'shared', notebook.id)).catch(() => undefined);
  await deleteDoc(doc(db, 'notebooks', notebook.id, 'invitations', member.uid)).catch(() => undefined);
  await logActivity(notebook.id, {
    type: 'member.removed',
    actorId: actor.uid,
    actorName: actor.displayName,
    detail: `Removed @${member.username}.`,
  });
}

export async function leaveNotebook(notebook: Notebook, actor: AppUser): Promise<void> {
  if (notebook.ownerId === actor.uid) throw new Error('The owner cannot leave their own notebook.');
  await deleteDoc(doc(db, 'notebooks', notebook.id, 'members', actor.uid));
  await deleteDoc(doc(db, 'users', actor.uid, 'shared', notebook.id)).catch(() => undefined);
}

/* ------------------------------------------------------------------ */
/* Access requests                                                     */
/* ------------------------------------------------------------------ */

export function watchAccessRequests(notebookId: string, onChange: (requests: AccessRequest[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'notebooks', notebookId, 'accessRequests'), orderBy('requestedAt', 'desc')),
    (snap) =>
      onChange(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: (data.uid as string) ?? d.id,
            displayName: (data.displayName as string) ?? 'Reader',
            username: (data.username as string) ?? '',
            avatarUrl: (data.avatarUrl as string | null) ?? null,
            message: (data.message as string) ?? '',
            status: (data.status as AccessRequest['status']) ?? 'pending',
            requestedAt: (data.requestedAt as AccessRequest['requestedAt']) ?? null,
            decidedAt: (data.decidedAt as AccessRequest['decidedAt']) ?? null,
          };
        }),
      ),
    (error) => {
      console.warn('watchAccessRequests failed', error.code);
      onChange([]);
    },
  );
}

export async function requestAccess(card: NotebookIdCard, actor: AppUser, message: string): Promise<void> {
  if (!card.sharingEnabled) throw new Error('This notebook is not open for requests. Ask the owner for an invite.');
  if (card.policy !== 'request') throw new Error('This notebook is invite-only. Ask the owner to invite you.');

  await setDoc(doc(db, 'notebooks', card.notebookId, 'accessRequests', actor.uid), {
    uid: actor.uid,
    displayName: actor.displayName,
    username: actor.username,
    avatarUrl: actor.avatarUrl,
    message: message.trim().slice(0, 300),
    status: 'pending',
    requestedAt: serverTimestamp(),
  });

  await logActivity(card.notebookId, {
    type: 'request.received',
    actorId: actor.uid,
    actorName: actor.displayName,
    detail: `Requested access as @${actor.username}.`,
  });
}

export async function approveAccessRequest(
  notebook: Notebook,
  actor: AppUser,
  request: AccessRequest,
  role: Exclude<NotebookRole, 'owner'>,
): Promise<void> {
  if (notebook.ownerId !== actor.uid) throw new Error('Only the owner can approve requests.');

  await setDoc(doc(db, 'notebooks', notebook.id, 'members', request.uid), {
    uid: request.uid,
    role,
    displayName: request.displayName,
    username: request.username,
    avatarUrl: request.avatarUrl,
    addedAt: serverTimestamp(),
    addedBy: actor.uid,
  });

  await writeSharedCard(notebook, request.uid, role, actor.displayName);

  await updateDoc(doc(db, 'notebooks', notebook.id, 'accessRequests', request.uid), {
    status: 'approved',
    decidedAt: serverTimestamp(),
  });

  await logActivity(notebook.id, {
    type: 'request.approved',
    actorId: actor.uid,
    actorName: actor.displayName,
    detail: `Approved @${request.username} as ${role}.`,
  });
}

export async function denyAccessRequest(
  notebook: Notebook,
  actor: AppUser,
  request: AccessRequest,
): Promise<void> {
  if (notebook.ownerId !== actor.uid) throw new Error('Only the owner can deny requests.');
  await updateDoc(doc(db, 'notebooks', notebook.id, 'accessRequests', request.uid), {
    status: 'denied',
    decidedAt: serverTimestamp(),
  });
  await logActivity(notebook.id, {
    type: 'request.denied',
    actorId: actor.uid,
    actorName: actor.displayName,
    detail: `Declined access for @${request.username}.`,
  });
}

/* ------------------------------------------------------------------ */
/* Sharing settings                                                    */
/* ------------------------------------------------------------------ */

export async function saveSharing(
  notebook: Notebook,
  actor: AppUser,
  sharing: NotebookSharing,
): Promise<void> {
  if (notebook.ownerId !== actor.uid) throw new Error('Only the owner can change sharing.');
  await updateNotebook(notebook, { sharing });
  // Keep the ID card honest: title is only published while sharing is on.
  await syncNotebookIdCard({ ...notebook, sharing }, actor.displayName);
  await logActivity(notebook.id, {
    type: sharing.enabled ? 'notebook.shared' : 'notebook.unshared',
    actorId: actor.uid,
    actorName: actor.displayName,
    detail: sharing.enabled
      ? `Sharing on (${sharing.policy === 'request' ? 'anyone with the ID can request' : 'invite only'}).`
      : 'Sharing turned off.',
  });
}

/* ------------------------------------------------------------------ */
/* Activity                                                            */
/* ------------------------------------------------------------------ */

export function watchActivity(notebookId: string, onChange: (events: ActivityEvent[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'notebooks', notebookId, 'activity'), orderBy('at', 'desc')),
    (snap) =>
      onChange(
        snap.docs.slice(0, 40).map((d) => {
          const data = d.data();
          return {
            id: d.id,
            type: (data.type as ActivityEvent['type']) ?? 'notebook.created',
            actorId: (data.actorId as string) ?? '',
            actorName: (data.actorName as string) ?? 'Someone',
            at: (data.at as ActivityEvent['at']) ?? null,
            detail: (data.detail as string) ?? '',
          };
        }),
      ),
    () => onChange([]),
  );
}
