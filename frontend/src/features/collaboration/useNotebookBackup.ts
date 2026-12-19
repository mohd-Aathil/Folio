import { useEffect } from 'react';
import type * as Y from 'yjs';
import { CLOUD_ORIGIN, saveSnapshot } from '../../services/documentSync';

/**
 * Copies the whole notebook document to Firestore shortly after each edit.
 * Only owners and editors save; viewers only read the stored copy.
 */
export function useNotebookBackup(
  doc: Y.Doc | null,
  notebookId: string | undefined,
  uid: string | undefined,
  canEdit: boolean,
): void {
  useEffect(() => {
    if (!doc || !notebookId || !uid || !canEdit) return;

    let stopped = false;
    let timer: number | null = null;
    let saving = false;
    let pending = false;

    const schedule = () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => void run(), 1500);
    };

    const run = async (): Promise<void> => {
      if (saving) {
        pending = true;
        return;
      }
      saving = true;
      try {
        await saveSnapshot(doc, notebookId, uid);
      } catch (error) {
        console.warn('notebook backup failed', (error as { code?: string }).code ?? error);
      } finally {
        saving = false;
        if (pending && !stopped) {
          pending = false;
          schedule();
        }
      }
    };

    const onUpdate = (_update: Uint8Array, origin: unknown) => {
      if (origin === CLOUD_ORIGIN) return;
      schedule();
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') void run();
    };

    doc.on('update', onUpdate);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);

    // A notebook that was only in the sync server comes back from Firestore too.
    void run();

    return () => {
      if (timer) window.clearTimeout(timer);
      doc.off('update', onUpdate);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
      stopped = true;
      void run();
    };
  }, [doc, notebookId, uid, canEdit]);
}
