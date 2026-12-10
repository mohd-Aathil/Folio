import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { FieldLabel, Input, Textarea } from '../ui/Input';
import { db } from '../../services/firebase';
import { lookupNotebookId } from '../../services/notebooks';
import { requestAccess } from '../../services/sharing';
import { useAuthStore } from '../../stores/authStore';
import { toastError, useUiStore } from '../../stores/uiStore';
import { getCover } from '../../data/design';
import { normalizeNotebookId } from '../../utils/ids';
import type { NotebookIdCard } from '../../types/models';

type Step = 'id' | 'found' | 'requested' | 'member';

export function JoinNotebookModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profile = useAuthStore((s) => s.profile);
  const navigate = useNavigate();
  const toast = useUiStore((s) => s.toast);

  const [publicId, setPublicId] = useState('');
  const [card, setCard] = useState<NotebookIdCard | null>(null);
  const [step, setStep] = useState<Step>('id');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setStep('id');
    setCard(null);
    setPublicId('');
    setMessage('');
    setError(null);
    onClose();
  };

  const lookup = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!profile) return;
    setBusy(true);
    setError(null);
    try {
      const found = await lookupNotebookId(normalizeNotebookId(publicId));
      if (!found) {
        setError('No notebook uses that ID.');
        return;
      }
      // Membership is readable only to members, so a denied read means "not a member".
      const memberSnap = await getDoc(doc(db, 'notebooks', found.notebookId, 'members', profile.uid)).catch(() => null);
      if (memberSnap?.exists()) {
        setCard(found);
        setStep('member');
        return;
      }
      setCard(found);
      setStep('found');
    } catch (err) {
      setError('Could not look up that ID. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const sendRequest = async () => {
    if (!card || !profile) return;
    setBusy(true);
    setError(null);
    try {
      await requestAccess(card, profile, message);
      setStep('requested');
      toast('Request sent. The owner decides next.', 'success');
    } catch (err) {
      toastError(err);
      setError(err instanceof Error ? err.message : 'Could not send the request.');
    } finally {
      setBusy(false);
    }
  };

  const cover = getCover(card?.coverId ?? 'olive-linen');

  return (
    <Modal
      open={open}
      onClose={close}
      title="Join a notebook"
      eyebrow="Shared with you"
      description="Enter the notebook ID the owner gave you."
      footer={
        step === 'found' && card?.sharingEnabled && card.policy === 'request' ? (
          <>
            <Button variant="ghost" onClick={() => setStep('id')}>
              Back
            </Button>
            <Button variant="primary" loading={busy} onClick={sendRequest}>
              Request access
            </Button>
          </>
        ) : step === 'member' && card ? (
          <Button variant="primary" onClick={() => navigate(`/n/${card.notebookId}`)}>
            Open notebook
          </Button>
        ) : (
          <Button variant="ghost" onClick={close}>
            Close
          </Button>
        )
      }
    >
      {step === 'id' ? (
        <form onSubmit={lookup} className="space-y-4">
          <div>
            <FieldLabel htmlFor="join-id">Notebook ID</FieldLabel>
            <Input
              id="join-id"
              autoFocus
              value={publicId}
              onChange={(e) => setPublicId(e.target.value.toUpperCase())}
              placeholder="FOLIO-TRAVEL"
              className="font-mono tracking-[0.16em]"
            />
          </div>
          {error ? (
            <p role="alert" className="rounded-folio border border-[#d9b3ac] bg-[#fbf0ee] px-3 py-2 text-sm text-[#8c352f]">
              {error}
            </p>
          ) : null}
          <Button variant="primary" loading={busy} onClick={lookup} className="w-full">
            Find the notebook
          </Button>
          <p className="text-[11px] leading-relaxed text-muted">
            A notebook ID is not a password. The owner still decides who comes in.
          </p>
        </form>
      ) : null}

      {step === 'found' && card ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-folio border border-sand bg-ivory/60 p-3">
            <div
              className="h-14 w-11 shrink-0 rounded-[4px] shadow-soft"
              style={{ background: cover.css }}
              aria-hidden
            />
            <div className="min-w-0">
              {card.sharingEnabled ? (
                <p className="truncate text-sm font-medium text-charcoal">{card.title || 'Shared notebook'}</p>
              ) : (
                <p className="text-sm font-medium text-charcoal">A private notebook</p>
              )}
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted">{normalizeNotebookId(publicId)}</p>
            </div>
          </div>

          {!card.sharingEnabled ? (
            <p className="rounded-folio border border-sand bg-cream px-3 py-2 text-sm leading-relaxed text-muted">
              Sharing is turned off. Ask the owner to invite you by username.
            </p>
          ) : card.policy === 'invite' ? (
            <p className="rounded-folio border border-sand bg-cream px-3 py-2 text-sm leading-relaxed text-muted">
              This notebook is invite-only. Ask <span className="text-charcoal">{card.ownerDisplayName}</span> to
              invite <span className="text-charcoal">@{profile?.username}</span>.
            </p>
          ) : (
            <div>
              <FieldLabel htmlFor="join-message" hint="Optional">
                Note to the owner
              </FieldLabel>
              <Textarea
                id="join-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Hi! I would love to read along."
                maxLength={300}
              />
            </div>
          )}

          {error ? (
            <p role="alert" className="rounded-folio border border-[#d9b3ac] bg-[#fbf0ee] px-3 py-2 text-sm text-[#8c352f]">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}

      {step === 'member' && card ? (
        <p className="text-sm leading-relaxed text-muted">
          You are already part of this notebook. Open it to keep writing.
        </p>
      ) : null}

      {step === 'requested' ? (
        <p className="text-sm leading-relaxed text-muted">
          Your request is with the owner. Once they approve it, the notebook appears under “Shared with
          me”.
        </p>
      ) : null}
    </Modal>
  );
}
