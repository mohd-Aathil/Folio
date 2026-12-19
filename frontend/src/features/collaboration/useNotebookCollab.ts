import { useEffect, useState } from 'react';
import * as Y from 'yjs';
import { IndexeddbPersistence } from 'y-indexeddb';
import { HocuspocusProvider } from '@hocuspocus/provider';
import { ySyncPluginKey } from 'y-prosemirror';
import { auth } from '../../services/firebase';
import { applyCloudSnapshot } from '../../services/documentSync';
import { colorFromId } from '../../utils/ids';
import type { AppUser, CollabStatus } from '../../types/models';
import { LOCAL_ORIGIN, pagesMap } from './yjsModel';

const CONFIGURED_COLLAB_URL = import.meta.env.VITE_COLLAB_URL || 'ws://127.0.0.1:1234';

function isLoopback(url: string): boolean {
  return /\/\/(127\.0\.0\.1|localhost|\[::1\])(:|\/|$)/i.test(url);
}

/**
 * A loopback address only works on the machine that runs the sync server. On a
 * deployed page it would point at the visitor's own device, so live sync is off
 * instead of showing a false "Synced" badge.
 */
function resolveCollabUrl(): string | null {
  if (!isLoopback(CONFIGURED_COLLAB_URL)) return CONFIGURED_COLLAB_URL;
  const host = typeof window === 'undefined' ? '' : window.location.hostname;
  const pageIsLocal = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  return pageIsLocal ? CONFIGURED_COLLAB_URL : null;
}

export interface CollabConnection {
  doc: Y.Doc | null;
  provider: HocuspocusProvider | null;
  status: CollabStatus;
  synced: boolean;
  error: string | null;
  undoManager: Y.UndoManager | null;
}

export function documentName(notebookId: string): string {
  return `notebook:${notebookId}`;
}

/**
 * One Y.Doc per notebook, cached in IndexedDB and synced over Hocuspocus.
 * The Firebase ID token is read lazily so reconnects always use a fresh one.
 */
export function useNotebookCollab(notebookId: string | undefined, user: AppUser | null): CollabConnection {
  const [doc, setDoc] = useState<Y.Doc | null>(null);
  const [provider, setProvider] = useState<HocuspocusProvider | null>(null);
  const [undoManager, setUndoManager] = useState<Y.UndoManager | null>(null);
  const [status, setStatus] = useState<CollabStatus>('connecting');
  const [synced, setSynced] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!notebookId || !user) return;

    const collabUrl = resolveCollabUrl();
    const local = new Y.Doc();
    // The cache belongs to one account. A shared key would show one person's
    // pages to the next account that signs in on the same device.
    const persistence = new IndexeddbPersistence(
      `folio-notebook:${user.uid}:${notebookId}`,
      local,
    );
    const manager = new Y.UndoManager(pagesMap(local), {
      trackedOrigins: new Set<unknown>([null, LOCAL_ORIGIN, ySyncPluginKey]),
      captureTimeout: 700,
    });

    // The Firestore copy is the durable one: the sync server may have lost
    // its disk. Yjs merges it safely with the local cache and the live sync.
    void applyCloudSnapshot(local, notebookId).catch((err) => {
      console.warn('cloud snapshot load failed', (err as { code?: string }).code ?? err);
    });

    setDoc(local);
    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>).__folioDoc = local;
    }
    setUndoManager(manager);
    setStatus(collabUrl ? 'connecting' : 'unavailable');
    setSynced(false);

    if (!collabUrl) {
      setDoc(local);
      setUndoManager(manager);
      return () => {
        manager.destroy();
        persistence.destroy();
        local.destroy();
        setDoc(null);
        setUndoManager(null);
      };
    }

    const remote = new HocuspocusProvider({
      url: collabUrl,
      name: documentName(notebookId),
      document: local,
      token: async () => {
        const current = auth.currentUser;
        if (!current) return '';
        return current.getIdToken();
      },
      onStatus: ({ status: next }) => {
        setStatus(next === 'connected' ? 'connected' : next === 'connecting' ? 'connecting' : 'disconnected');
      },
      onSynced: () => setSynced(true),
      onAuthenticationFailed: ({ reason }) => {
        setStatus('denied');
        setError(reason || 'The collaboration server did not accept your session.');
      },
      onDisconnect: () => setSynced(false),
    });

    void persistence.whenSynced.then(() => {
      if (!local.store) return;
    });

    setProvider(remote);
    if (remote.awareness && user) {
      remote.awareness.setLocalStateField('user', {
        id: user.uid,
        name: user.displayName,
        color: colorFromId(user.uid),
        avatarUrl: user.avatarUrl,
      });
    }

    return () => {
      remote.destroy();
      manager.destroy();
      persistence.destroy();
      local.destroy();
      setDoc(null);
      setProvider(null);
      setUndoManager(null);
    };
  }, [notebookId, user?.uid, user?.displayName, user?.avatarUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  return { doc, provider, status, synced, error, undoManager };
}
