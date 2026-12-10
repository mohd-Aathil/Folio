import { useState, type ReactNode } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  tone?: 'danger' | 'primary';
  /** When set, the user must type this exact text before the action unlocks. */
  requireText?: string;
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'primary',
  requireText,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const unlocked = !requireText || typed.trim() === requireText;

  const run = async () => {
    if (!unlocked) return;
    setBusy(true);
    try {
      await onConfirm();
      setTyped('');
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      width="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} loading={busy} disabled={!unlocked} onClick={run}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {description ? <div className="text-sm leading-relaxed text-muted">{description}</div> : null}
      {requireText ? (
        <div className="mt-4">
          <p className="mb-1 text-xs text-muted">
            Type <span className="font-mono text-charcoal">{requireText}</span> to continue.
          </p>
          <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={requireText} autoFocus />
        </div>
      ) : null}
    </Modal>
  );
}
