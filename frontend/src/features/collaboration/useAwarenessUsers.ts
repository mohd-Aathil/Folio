import { useEffect, useState } from 'react';
import type { HocuspocusProvider } from '@hocuspocus/provider';
import type { Awareness } from 'y-protocols/awareness';
import { readAwarenessUsers, type AwarenessUser } from './yjsModel';

export function useAwarenessUsers(provider: HocuspocusProvider | null): AwarenessUser[] {
  const [users, setUsers] = useState<AwarenessUser[]>([]);

  useEffect(() => {
    if (!provider) {
      setUsers([]);
      return;
    }
    const awareness: Awareness | null = provider.awareness;
    if (!awareness) return;

    const update = () => {
      setUsers(readAwarenessUsers(awareness.getStates() as Map<number, Record<string, unknown>>));
    };
    update();
    awareness.on('change', update);
    awareness.on('update', update);
    return () => {
      awareness.off('change', update);
      awareness.off('update', update);
    };
  }, [provider]);

  return users;
}
