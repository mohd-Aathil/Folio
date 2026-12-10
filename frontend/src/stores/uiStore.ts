import { create } from 'zustand';

export interface Toast {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface UiState {
  toasts: Toast[];
  toast: (message: string, tone?: Toast['tone']) => void;
  dismiss: (id: string) => void;
}

export const useUiStore = create<UiState>((set) => ({
  toasts: [],
  toast: (message, tone = 'info') => {
    const id = Math.random().toString(36).slice(2);
    set((state) => ({ toasts: [...state.toasts.slice(-2), { id, message, tone }] }));
    window.setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 4200);
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));

export function toastError(error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  const friendly = message.includes('permission')
    ? 'You do not have permission to do that.'
    : message.includes('unavailable')
      ? 'The journal server is not reachable. Check your connection.'
      : message;
  useUiStore.getState().toast(friendly, 'error');
}
