import { X } from 'lucide-react';
import { useUiStore } from '../../stores/uiStore';
import { cn } from '../../utils/cn';

const TONES = {
  info: 'border-sand bg-cream text-charcoal',
  success: 'border-sage/40 bg-[#f3f5ef] text-sage',
  error: 'border-[#c9a19a] bg-[#fbf0ee] text-[#8c352f]',
};

export function ToastHost() {
  const toasts = useUiStore((state) => state.toasts);
  const dismiss = useUiStore((state) => state.dismiss);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={cn(
            'pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-folio border px-4 py-3 text-sm shadow-soft',
            TONES[toast.tone],
          )}
        >
          <span className="flex-1 leading-relaxed">{toast.message}</span>
          <button onClick={() => dismiss(toast.id)} aria-label="Dismiss" className="mt-0.5 opacity-60 hover:opacity-100">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
