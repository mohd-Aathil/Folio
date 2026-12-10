import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { FieldLabel, Input, Select, Textarea } from '../ui/Input';
import { COVERS, PAGE_BACKGROUNDS, THEMES, getCover } from '../../data/design';
import { createNotebook, isNotebookIdAvailable } from '../../services/notebooks';
import { generateNotebookPublicId, normalizeNotebookId } from '../../utils/ids';
import { useAuthStore } from '../../stores/authStore';
import { toastError, useUiStore } from '../../stores/uiStore';
import { cn } from '../../utils/cn';
import type { PageBackground } from '../../types/models';

export function CreateNotebookModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profile = useAuthStore((s) => s.profile);
  const navigate = useNavigate();
  const toast = useUiStore((s) => s.toast);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [customId, setCustomId] = useState('');
  const [useCustomId, setUseCustomId] = useState(false);
  const [coverId, setCoverId] = useState('olive-linen');
  const [themeId, setThemeId] = useState('morning-milk');
  const [background, setBackground] = useState<PageBackground>('lined');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generatedId = useMemo(() => generateNotebookPublicId(), [open]);
  const theme = THEMES.find((t) => t.id === themeId) ?? THEMES[0];

  const reset = () => {
    setTitle('');
    setDescription('');
    setCustomId('');
    setUseCustomId(false);
    setCoverId('olive-linen');
    setThemeId('morning-milk');
    setBackground('lined');
    setError(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!profile) return;
    if (!title.trim()) {
      setError('Give the notebook a name.');
      return;
    }

    const publicId = useCustomId ? normalizeNotebookId(customId) : generatedId;
    setBusy(true);
    setError(null);
    try {
      if (useCustomId) {
        const available = await isNotebookIdAvailable(publicId);
        if (!available) {
          setError('That ID is not available. Custom IDs look like FOLIO-TRAVEL.');
          setBusy(false);
          return;
        }
      }
      const { notebook } = await createNotebook({
        title,
        description,
        publicId,
        coverId,
        themeId,
        background,
        defaultFont: theme.defaultFont,
        ownerId: profile.uid,
        ownerDisplayName: profile.displayName,
        ownerUsername: profile.username,
        ownerAvatarUrl: profile.avatarUrl,
      });
      toast('Notebook created. The first page is yours.', 'success');
      reset();
      onClose();
      navigate(`/n/${notebook.id}`);
    } catch (err) {
      toastError(err);
      setError(err instanceof Error ? err.message : 'Could not create the notebook.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="A new notebook"
      eyebrow="Start fresh"
      description="Give it a name, a cover and a little character."
      width="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={busy} onClick={submit}>
            Create notebook
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        <div>
          <FieldLabel htmlFor="nb-title">Title</FieldLabel>
          <Input
            id="nb-title"
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Sunday mornings"
            maxLength={80}
          />
        </div>
        <div>
          <FieldLabel htmlFor="nb-desc" hint="Optional">
            Description
          </FieldLabel>
          <Textarea
            id="nb-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Small things I do not want to forget."
            maxLength={200}
          />
        </div>

        <div>
          <FieldLabel>Notebook ID</FieldLabel>
          <div className="rounded-folio border border-sand bg-ivory/70 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setUseCustomId(false)}
                className={cn(
                  'rounded-full px-3 py-1 text-xs transition-colors',
                  !useCustomId ? 'bg-brown text-cream' : 'bg-beige text-muted hover:text-charcoal',
                )}
              >
                Generate for me
              </button>
              <button
                type="button"
                onClick={() => {
                  setUseCustomId(true);
                  if (!customId) setCustomId('FOLIO-');
                }}
                className={cn(
                  'rounded-full px-3 py-1 text-xs transition-colors',
                  useCustomId ? 'bg-brown text-cream' : 'bg-beige text-muted hover:text-charcoal',
                )}
              >
                Choose my own
              </button>
            </div>
            {useCustomId ? (
              <Input
                className="mt-3 font-mono tracking-[0.14em]"
                value={customId}
                onChange={(e) => setCustomId(e.target.value.toUpperCase())}
                placeholder="FOLIO-MYMEMORIES"
                maxLength={24}
              />
            ) : (
              <p className="mt-3 font-mono text-lg tracking-[0.18em] text-charcoal">{generatedId}</p>
            )}
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              People use this ID to ask for access. It is not a password.
            </p>
          </div>
        </div>

        <div>
          <FieldLabel>Cover</FieldLabel>
          <div className="grid grid-cols-5 gap-2">
            {COVERS.map((cover) => (
              <button
                key={cover.id}
                type="button"
                title={cover.name}
                onClick={() => setCoverId(cover.id)}
                className={cn(
                  'relative h-14 overflow-hidden rounded-[6px] border transition-all',
                  coverId === cover.id
                    ? 'border-brown ring-2 ring-brown/25'
                    : 'border-sand hover:border-muted/50',
                  cover.texture === 'linen' && 'cover-linen',
                  cover.texture === 'grain' && 'cover-grain',
                )}
                style={{ background: cover.css }}
              >
                <span className="absolute inset-x-2 bottom-2 h-[2px] rounded" style={{ background: cover.accent }} />
                {coverId === cover.id ? (
                  <Check size={13} className="absolute right-1.5 top-1.5 text-white drop-shadow" />
                ) : null}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-muted">{getCover(coverId).name}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="nb-theme">Theme</FieldLabel>
            <Select
              id="nb-theme"
              value={themeId}
              onChange={(e) => {
                setThemeId(e.target.value);
                const next = THEMES.find((t) => t.id === e.target.value);
                if (next) setBackground(next.defaultBackground);
              }}
            >
              {THEMES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="nb-bg">Paper</FieldLabel>
            <Select
              id="nb-bg"
              value={background}
              onChange={(e) => setBackground(e.target.value as PageBackground)}
            >
              {PAGE_BACKGROUNDS.map((bg) => (
                <option key={bg.id} value={bg.id}>
                  {bg.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {error ? (
          <p role="alert" className="rounded-folio border border-[#d9b3ac] bg-[#fbf0ee] px-3 py-2 text-sm text-[#8c352f]">
            {error}
          </p>
        ) : null}
        <button type="submit" className="hidden" aria-hidden />
      </form>
    </Modal>
  );
}
