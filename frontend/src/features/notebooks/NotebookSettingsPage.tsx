import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  LogOut,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { toastError, useUiStore } from '../../stores/uiStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { FieldLabel, Input, Select, Textarea } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/EmptyState';
import { ConfirmDialog } from '../../components/modals/ConfirmDialog';
import {
  deleteNotebook,
  syncNotebookIdCard,
  updateNotebook,
  watchNotebook,
} from '../../services/notebooks';
import {
  approveAccessRequest,
  changeMemberRole,
  denyAccessRequest,
  inviteByUsername,
  leaveNotebook,
  removeMember,
  saveSharing,
  watchAccessRequests,
  watchActivity,
  watchMembers,
} from '../../services/sharing';
import { COVERS, THEMES, getCover } from '../../data/design';
import { cn, classForRole } from '../../utils/cn';
import { formatRelative } from '../../utils/format';
import type {
  AccessRequest,
  ActivityEvent,
  Member,
  Notebook,
  NotebookRole,
  NotebookSharing,
} from '../../types/models';

type Tab = 'general' | 'sharing' | 'members' | 'requests' | 'activity';

const TABS: { id: Tab; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'sharing', label: 'Sharing' },
  { id: 'members', label: 'People' },
  { id: 'requests', label: 'Requests' },
  { id: 'activity', label: 'History' },
];

export default function NotebookSettingsPage() {
  const { notebookId } = useParams<{ notebookId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const profile = useAuthStore((s) => s.profile);
  const toast = useUiStore((s) => s.toast);

  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [denied, setDenied] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<Exclude<NotebookRole, 'owner'>>('viewer');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);

  const tab = (searchParams.get('tab') as Tab | null) ?? 'general';

  useEffect(() => {
    if (!notebookId) return;
    return watchNotebook(notebookId, (next) => {
      setNotebook(next);
      if (!next) setDenied(true);
    });
  }, [notebookId]);

  useEffect(() => {
    if (!notebookId) return;
    return watchMembers(notebookId, setMembers);
  }, [notebookId]);

  useEffect(() => {
    if (!notebookId || !notebook || notebook.ownerId !== profile?.uid) return;
    return watchAccessRequests(notebookId, setRequests);
  }, [notebookId, notebook, profile]);

  useEffect(() => {
    if (!notebookId) return;
    return watchActivity(notebookId, setActivity);
  }, [notebookId]);

  useEffect(() => {
    if (!notebook) return;
    setTitle(notebook.title);
    setDescription(notebook.description);
  }, [notebook?.title, notebook?.description, notebook]);

  const role: NotebookRole | null = useMemo(() => {
    if (!notebook || !profile) return null;
    if (notebook.ownerId === profile.uid) return 'owner';
    return members.find((member) => member.uid === profile.uid)?.role ?? null;
  }, [notebook, members, profile]);

  const isOwner = role === 'owner';
  const pending = requests.filter((request) => request.status === 'pending');

  if (denied || (!notebook && notebookId)) {
    return (
      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <ShieldCheck size={22} className="mx-auto text-muted" />
        <h1 className="mt-4 text-2xl text-charcoal">Settings are private</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          This notebook is not yours to manage, or it no longer exists.
        </p>
        <Link to="/app" className="mt-6 inline-flex text-sm text-brown underline underline-offset-4">
          Back to my journals
        </Link>
      </div>
    );
  }

  if (!notebook || !profile) return null;

  const saveGeneral = async () => {
    setBusy(true);
    try {
      await updateNotebook(notebook, { title, description });
      await syncNotebookIdCard({ ...notebook, title, description }, profile.displayName);
      toast('Notebook saved.', 'success');
    } catch (error) {
      toastError(error);
    } finally {
      setBusy(false);
    }
  };

  const applyCoverOrTheme = async (patch: { coverId?: string; themeId?: string }) => {
    try {
      await updateNotebook(notebook, patch);
      await syncNotebookIdCard({ ...notebook, ...patch }, profile.displayName);
    } catch (error) {
      toastError(error);
    }
  };

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(notebook.publicId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast(notebook.publicId, 'info');
    }
  };

  const updateSharing = async (patch: Partial<NotebookSharing>) => {
    const next: NotebookSharing = { ...notebook.sharing, ...patch };
    try {
      await saveSharing(notebook, profile, next);
    } catch (error) {
      toastError(error);
    }
  };

  const invite = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!inviteName.trim()) return;
    setBusy(true);
    try {
      await inviteByUsername(notebook, profile, inviteName.trim().replace(/^@/, ''), inviteRole);
      setInviteName('');
      toast('Invite sent. They can open the notebook now.', 'success');
    } catch (error) {
      toastError(error);
    } finally {
      setBusy(false);
    }
  };

  const decideRequest = async (request: AccessRequest, decision: 'viewer' | 'editor' | 'deny') => {
    try {
      if (decision === 'deny') await denyAccessRequest(notebook, profile, request);
      else await approveAccessRequest(notebook, profile, request, decision);
    } catch (error) {
      toastError(error);
    }
  };

  const remove = async (member: Member) => {
    try {
      await removeMember(notebook, profile, member);
      toast(`Removed @${member.username}.`, 'success');
    } catch (error) {
      toastError(error);
    }
  };

  const changeRole = async (member: Member, next: Exclude<NotebookRole, 'owner'>) => {
    try {
      await changeMemberRole(notebook, profile, member, next);
    } catch (error) {
      toastError(error);
    }
  };

  const destroy = async () => {
    try {
      await deleteNotebook(notebook);
      toast('Notebook deleted.', 'success');
      navigate('/app');
    } catch (error) {
      toastError(error);
    }
  };

  const leave = async () => {
    try {
      await leaveNotebook(notebook, profile);
      toast('You left the notebook.', 'success');
      navigate('/app');
    } catch (error) {
      toastError(error);
    }
  };

  const cover = getCover(notebook.coverId);

  return (
    <div className="mx-auto max-w-4xl px-5 pb-24 pt-8 sm:px-8">
      <Link to={`/n/${notebook.id}`} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-charcoal">
        <ArrowLeft size={15} /> Back to the notebook
      </Link>

      <div className="mt-5 flex items-start gap-4">
        <div
          className={cn('h-20 w-15 shrink-0 rounded-[4px] shadow-page', cover.texture === 'linen' && 'cover-linen', cover.texture === 'grain' && 'cover-grain')}
          style={{ background: cover.css, width: 58, height: 78 }}
          aria-hidden
        />
        <div className="min-w-0">
          <h1 className="truncate text-[28px] leading-tight text-charcoal">{notebook.title}</h1>
          <button
            onClick={copyId}
            className="mt-1 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-muted hover:text-charcoal"
          >
            {notebook.publicId} {copied ? <Check size={11} /> : <Copy size={11} />}
          </button>
          <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-rose">
            {role ? <span className={cn('rounded-full px-2 py-0.5', classForRole(role))}>{role}</span> : null}
          </p>
        </div>
      </div>

      <nav className="mt-7 flex flex-wrap gap-1 border-b border-sand pb-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            onClick={() => setSearchParams({ tab: item.id }, { replace: true })}
            className={cn(
              'rounded-full px-3 py-1.5 text-sm transition-colors',
              tab === item.id ? 'bg-charcoal text-cream' : 'text-muted hover:bg-beige hover:text-charcoal',
            )}
          >
            {item.label}
            {item.id === 'requests' && pending.length ? (
              <span className="ml-1.5 rounded-full bg-rose/30 px-1.5 text-[10px] text-charcoal">{pending.length}</span>
            ) : null}
          </button>
        ))}
      </nav>

      {tab === 'general' ? (
        <section className="mt-6 space-y-6">
          <div className="rounded-2xl border border-sand bg-cream p-6 shadow-soft">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="settings-title">Title</FieldLabel>
                <Input
                  id="settings-title"
                  value={title}
                  disabled={!isOwner}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={80}
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="settings-desc" hint="Shown on notebook cards">
                  Description
                </FieldLabel>
                <Textarea
                  id="settings-desc"
                  value={description}
                  disabled={!isOwner}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={200}
                />
              </div>
              <div>
                <FieldLabel>Notebook ID</FieldLabel>
                <p className="font-mono text-sm tracking-[0.14em] text-charcoal">{notebook.publicId}</p>
                <p className="mt-1 text-[11px] text-muted">IDs are fixed once a notebook exists.</p>
              </div>
              <div>
                <FieldLabel>Created</FieldLabel>
                <p className="text-sm text-charcoal">{formatRelative(notebook.createdAt)}</p>
                <p className="mt-1 text-[11px] text-muted">{notebook.pageCount} pages</p>
              </div>
            </div>
            {isOwner ? (
              <div className="mt-5 flex justify-end">
                <Button variant="primary" loading={busy} onClick={saveGeneral}>
                  Save changes
                </Button>
              </div>
            ) : (
              <p className="mt-4 text-xs text-muted">Only the owner can change these details.</p>
            )}
          </div>

          <div className="rounded-2xl border border-sand bg-cream p-6 shadow-soft">
            <h2 className="text-lg text-charcoal">Cover</h2>
            <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10">
              {COVERS.map((option) => (
                <button
                  key={option.id}
                  disabled={!isOwner}
                  onClick={() => applyCoverOrTheme({ coverId: option.id })}
                  title={option.name}
                  className={cn(
                    'relative aspect-[3/4] rounded-[4px] border transition-all',
                    notebook.coverId === option.id ? 'border-brown ring-2 ring-brown/25' : 'border-sand hover:border-muted/50',
                    option.texture === 'linen' && 'cover-linen',
                    option.texture === 'grain' && 'cover-grain',
                  )}
                  style={{ background: option.css }}
                >
                  {notebook.coverId === option.id ? (
                    <Check size={11} className="absolute right-1 top-1 text-white drop-shadow" />
                  ) : null}
                </button>
              ))}
            </div>
            <h2 className="mt-6 text-lg text-charcoal">Paper theme</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {THEMES.map((option) => (
                <button
                  key={option.id}
                  disabled={!isOwner}
                  onClick={() => applyCoverOrTheme({ themeId: option.id })}
                  className={cn(
                    'rounded-folio border px-3 py-2 text-left text-xs transition-colors',
                    notebook.themeId === option.id
                      ? 'border-brown bg-beige/60 text-charcoal'
                      : 'border-sand text-muted hover:text-charcoal',
                  )}
                >
                  <span className="block font-medium">{option.name}</span>
                  <span className="mt-1 flex items-center gap-1">
                    <span className="h-3 w-3 rounded-full border border-black/10" style={{ background: option.paper }} />
                    <span className="h-3 w-3 rounded-full border border-black/10" style={{ background: option.accent }} />
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#d9b3ac] bg-[#fbf6f3] p-6">
            <h2 className="text-lg text-charcoal">{isOwner ? 'Delete this notebook' : 'Leave this notebook'}</h2>
            <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-muted">
              {isOwner
                ? 'Every page, member and request is removed for everyone. This cannot be undone.'
                : 'You lose access to the pages. The owner keeps the notebook.'}
            </p>
            {isOwner ? (
              <Button variant="danger" size="sm" className="mt-4" icon={<Trash2 size={14} />} onClick={() => setDeleteOpen(true)}>
                Delete notebook
              </Button>
            ) : (
              <Button variant="danger" size="sm" className="mt-4" icon={<LogOut size={14} />} onClick={() => setLeaveOpen(true)}>
                Leave notebook
              </Button>
            )}
          </div>
        </section>
      ) : null}

      {tab === 'sharing' ? (
        <section className="mt-6 space-y-4">
          <div className="rounded-2xl border border-sand bg-cream p-6 shadow-soft">
            <h2 className="text-lg text-charcoal">Sharing</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Sharing lets other readers join with the notebook ID. The ID never grants access by itself.
            </p>

            <label className="mt-5 flex items-start gap-3 rounded-folio border border-sand bg-ivory/60 p-3">
              <input
                type="checkbox"
                checked={notebook.sharing.enabled}
                disabled={!isOwner}
                onChange={(e) => updateSharing({ enabled: e.target.checked })}
                className="mt-0.5 accent-[#80664F]"
              />
              <span>
                <span className="block text-sm text-charcoal">Allow people with the ID to find this notebook</span>
                <span className="block text-[11px] text-muted">
                  When off, the title is hidden and requests are refused.
                </span>
              </span>
            </label>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {[
                {
                  id: 'invite' as const,
                  title: 'Invite only',
                  body: 'You add people by username. They join straight away.',
                },
                {
                  id: 'request' as const,
                  title: 'Ask to join',
                  body: 'People with the ID send a request. You approve each one.',
                },
              ].map((policy) => (
                <button
                  key={policy.id}
                  disabled={!isOwner || !notebook.sharing.enabled}
                  onClick={() => updateSharing({ policy: policy.id })}
                  className={cn(
                    'rounded-folio border px-3 py-3 text-left transition-colors',
                    notebook.sharing.policy === policy.id
                      ? 'border-brown bg-beige/60'
                      : 'border-sand hover:border-muted/50',
                    (!notebook.sharing.enabled || !isOwner) && 'opacity-60',
                  )}
                >
                  <span className="block text-sm font-medium text-charcoal">{policy.title}</span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">{policy.body}</span>
                </button>
              ))}
            </div>

            <div className="mt-5 rounded-folio border border-sand bg-ivory/70 p-3">
              <FieldLabel>Notebook ID to share</FieldLabel>
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-lg tracking-[0.16em] text-charcoal">{notebook.publicId}</span>
                <Button size="sm" onClick={copyId} icon={copied ? <Check size={13} /> : <Copy size={13} />}>
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
            </div>
            {!isOwner ? <p className="mt-3 text-xs text-muted">Only the owner can change sharing settings.</p> : null}
          </div>
        </section>
      ) : null}

      {tab === 'members' ? (
        <section className="mt-6 space-y-4">
          {isOwner ? (
            <form onSubmit={invite} className="rounded-2xl border border-sand bg-cream p-6 shadow-soft">
              <h2 className="text-lg text-charcoal">Invite a reader</h2>
              <p className="mt-1 text-sm text-muted">Use their Folio username.</p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <div className="flex-1">
                  <FieldLabel htmlFor="invite-name">Username</FieldLabel>
                  <Input
                    id="invite-name"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value.toLowerCase())}
                    placeholder="theo_marsh"
                  />
                </div>
                <div className="sm:w-40">
                  <FieldLabel htmlFor="invite-role">Role</FieldLabel>
                  <Select
                    id="invite-role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as Exclude<NotebookRole, 'owner'>)}
                  >
                    <option value="viewer">Viewer</option>
                    <option value="editor">Editor</option>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button type="submit" variant="primary" loading={busy} icon={<UserPlus size={15} />}>
                    Invite
                  </Button>
                </div>
              </div>
            </form>
          ) : null}

          <div className="rounded-2xl border border-sand bg-cream p-6 shadow-soft">
            <h2 className="text-lg text-charcoal">People with access</h2>
            <ul className="mt-4 space-y-2">
              {members.map((member) => (
                <li
                  key={member.uid}
                  className="flex flex-wrap items-center gap-3 rounded-folio border border-sand/80 bg-ivory/60 px-3 py-2.5"
                >
                  <Avatar name={member.displayName} src={member.avatarUrl} size={30} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-charcoal">{member.displayName}</p>
                    <p className="truncate text-[11px] text-muted">@{member.username}</p>
                  </div>
                  {isOwner && member.role !== 'owner' ? (
                    <>
                      <Select
                        value={member.role}
                        onChange={(e) => changeRole(member, e.target.value as Exclude<NotebookRole, 'owner'>)}
                        className="h-8 w-28 text-xs"
                        aria-label={`Role for ${member.username}`}
                      >
                        <option value="viewer">Viewer</option>
                        <option value="editor">Editor</option>
                      </Select>
                      <button
                        onClick={() => remove(member)}
                        className="rounded-full p-1.5 text-muted hover:bg-beige hover:text-[#8c352f]"
                        aria-label={`Remove ${member.username}`}
                      >
                        <X size={14} />
                      </button>
                    </>
                  ) : (
                    <span className={cn('rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider', classForRole(member.role))}>
                      {member.role}
                    </span>
                  )}
                </li>
              ))}
              {members.length === 0 ? (
                <li className="text-sm text-muted">No members loaded yet.</li>
              ) : null}
            </ul>
          </div>
        </section>
      ) : null}

      {tab === 'requests' ? (
        <section className="mt-6">
          {!isOwner ? (
            <EmptyState title="Only the owner sees requests">
              Ask the owner to invite you if you need someone else to join.
            </EmptyState>
          ) : requests.length === 0 ? (
            <EmptyState title="No requests yet">
              When sharing is set to “Ask to join”, requests land here.
            </EmptyState>
          ) : (
            <div className="space-y-3">
              {requests.map((request) => (
                <div
                  key={request.uid}
                  className="rounded-2xl border border-sand bg-cream p-4 shadow-soft"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <Avatar name={request.displayName} src={request.avatarUrl} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-charcoal">
                        {request.displayName} <span className="text-muted">@{request.username}</span>
                      </p>
                      <p className="text-[11px] text-muted">Asked {formatRelative(request.requestedAt)}</p>
                    </div>
                    {request.status === 'pending' ? (
                      <div className="flex gap-1.5">
                        <Button size="sm" variant="ghost" onClick={() => decideRequest(request, 'deny')} icon={<X size={13} />}>
                          Decline
                        </Button>
                        <Button size="sm" onClick={() => decideRequest(request, 'viewer')}>
                          Viewer
                        </Button>
                        <Button size="sm" variant="primary" onClick={() => decideRequest(request, 'editor')}>
                          Editor
                        </Button>
                      </div>
                    ) : (
                      <span className="rounded-full bg-beige px-2 py-0.5 text-[10px] uppercase tracking-wider text-muted">
                        {request.status}
                      </span>
                    )}
                  </div>
                  {request.message ? (
                    <p className="mt-2 border-l-2 border-rose/50 pl-3 font-hand text-[17px] leading-snug text-ink/80">
                      “{request.message}”
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {tab === 'activity' ? (
        <section className="mt-6">
          {activity.length === 0 ? (
            <EmptyState title="Nothing written down yet">
              Sharing, invitations and role changes appear here.
            </EmptyState>
          ) : (
            <ol className="space-y-3">
              {activity.map((event) => (
                <li key={event.id} className="flex gap-3 rounded-folio border border-sand/70 bg-cream px-4 py-3">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose" />
                  <div>
                    <p className="text-sm text-charcoal">{event.detail}</p>
                    <p className="text-[11px] text-muted">
                      {event.actorName} · {formatRelative(event.at)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      ) : null}

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this notebook?"
        description="Pages, members, requests and images access will be removed for everyone."
        confirmLabel="Delete notebook"
        tone="danger"
        requireText="DELETE"
        onConfirm={destroy}
        onClose={() => setDeleteOpen(false)}
      />
      <ConfirmDialog
        open={leaveOpen}
        title="Leave this notebook?"
        description="Your access ends now. You can ask the owner for a new invite later."
        confirmLabel="Leave"
        tone="danger"
        onConfirm={leave}
        onClose={() => setLeaveOpen(false)}
      />
    </div>
  );
}
