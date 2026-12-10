import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Plus, Search, UserPlus, X } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/EmptyState';
import { CreateNotebookModal } from '../../components/modals/CreateNotebookModal';
import { JoinNotebookModal } from '../../components/modals/JoinNotebookModal';
import { NotebookCard } from './NotebookCard';
import {
  toggleFavorite,
  watchFavorites,
  watchOwnedNotebooks,
  watchSharedNotebooks,
} from '../../services/notebooks';
import { approveAccessRequest, denyAccessRequest } from '../../services/sharing';
import type { AccessRequest, Notebook, SharedNotebookRef } from '../../types/models';
import { toastError, useUiStore } from '../../stores/uiStore';
import { cn } from '../../utils/cn';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '../../services/firebase';

type Tab = 'all' | 'yours' | 'shared' | 'favorites';

const TABS: { id: Tab; label: string }[] = [
  { id: 'all', label: 'Everything' },
  { id: 'yours', label: 'Yours' },
  { id: 'shared', label: 'Shared with me' },
  { id: 'favorites', label: 'Favourites' },
];

interface RequestWithNotebook {
  request: AccessRequest;
  notebook: Notebook;
}

export function DashboardPage() {
  const profile = useAuthStore((s) => s.profile);
  const toast = useUiStore((s) => s.toast);

  const [owned, setOwned] = useState<Notebook[]>([]);
  const [shared, setShared] = useState<SharedNotebookRef[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<Tab>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [requests, setRequests] = useState<RequestWithNotebook[]>([]);

  useEffect(() => {
    if (!profile) return;
    const unsubOwned = watchOwnedNotebooks(profile.uid, setOwned);
    const unsubShared = watchSharedNotebooks(profile.uid, setShared);
    const unsubFav = watchFavorites(profile.uid, (rows) => setFavoriteIds(rows.map((r) => r.notebookId)));
    return () => {
      unsubOwned();
      unsubShared();
      unsubFav();
    };
  }, [profile]);

  const sharingNotebookIds = useMemo(
    () => owned.filter((nb) => nb.sharing.enabled).map((nb) => nb.id).join(','),
    [owned],
  );

  // Pending requests are only fetched for notebooks that accept requests,
  // which keeps Firestore reads small on the free tier.
  useEffect(() => {
    if (!profile) return;
    const targets = owned.filter((nb) => nb.sharing.enabled && nb.sharing.policy === 'request');
    if (targets.length === 0) {
      setRequests([]);
      return;
    }
    let cancelled = false;

    const load = async () => {
      const collected: RequestWithNotebook[] = [];
      for (const nb of targets) {
        try {
          const snap = await getDocs(
            query(
              collection(db, 'notebooks', nb.id, 'accessRequests'),
              where('status', '==', 'pending'),
              limit(20),
            ),
          );
          snap.docs.forEach((d) => {
            const data = d.data();
            collected.push({
              notebook: nb,
              request: {
                uid: d.id,
                displayName: (data.displayName as string) ?? 'Reader',
                username: (data.username as string) ?? '',
                avatarUrl: (data.avatarUrl as string | null) ?? null,
                message: (data.message as string) ?? '',
                status: 'pending',
                requestedAt: (data.requestedAt as AccessRequest['requestedAt']) ?? null,
              },
            });
          });
        } catch {
          // A notebook may be deleted while this loads.
        }
      }
      if (!cancelled) setRequests(collected);
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [sharingNotebookIds, owned, profile]);

  const allCards = useMemo(() => {
    const ownedCards = owned.map((nb) => ({
      key: nb.id,
      notebookId: nb.id,
      title: nb.title,
      publicId: nb.publicId,
      coverId: nb.coverId,
      updatedAt: nb.updatedAt,
      excerpt: nb.excerpt,
      role: 'owner' as const,
      ownerName: undefined,
      settingsHref: `/n/${nb.id}/settings`,
    }));
    const sharedCards = shared
      .filter((ref) => !owned.some((nb) => nb.id === ref.notebookId))
      .map((ref) => ({
        key: ref.notebookId,
        notebookId: ref.notebookId,
        title: ref.title,
        publicId: undefined,
        coverId: ref.coverId,
        updatedAt: ref.updatedAt,
        excerpt: '',
        role: ref.role,
        ownerName: ref.ownerDisplayName,
        settingsHref: undefined,
      }));
    return [...ownedCards, ...sharedCards];
  }, [owned, shared]);

  const visible = allCards.filter((card) => {
    if (tab === 'yours' && card.role !== 'owner') return false;
    if (tab === 'shared' && card.role === 'owner') return false;
    if (tab === 'favorites' && !favoriteIds.includes(card.notebookId)) return false;
    if (!search.trim()) return true;
    const needle = search.trim().toLowerCase();
    return (
      card.title.toLowerCase().includes(needle) ||
      (card.publicId ?? '').toLowerCase().includes(needle) ||
      (card.ownerName ?? '').toLowerCase().includes(needle)
    );
  });

  const decide = async (item: RequestWithNotebook, decision: 'viewer' | 'editor' | 'deny') => {
    if (!profile) return;
    try {
      if (decision === 'deny') await denyAccessRequest(item.notebook, profile, item.request);
      else await approveAccessRequest(item.notebook, profile, item.request, decision);
      setRequests((current) =>
        current.filter((entry) => !(entry.request.uid === item.request.uid && entry.notebook.id === item.notebook.id)),
      );
      toast(decision === 'deny' ? 'Request declined.' : `Approved as ${decision}.`, 'success');
    } catch (err) {
      toastError(err);
    }
  };

  if (!profile) return null;

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  })();

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-8 sm:px-8">
      <section className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-hand text-[22px] text-brown/80">{greeting},</p>
          <h1 className="text-[34px] leading-tight text-charcoal">{profile.displayName}</h1>
          <p className="mt-1.5 text-sm text-muted">
            {owned.length + shared.length === 0
              ? 'Your shelf is empty. Make the first notebook.'
              : `${owned.length} notebook${owned.length === 1 ? '' : 's'} of your own${
                  shared.length ? ` · ${shared.length} shared with you` : ''
                }`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" icon={<Plus size={16} />} onClick={() => setCreateOpen(true)}>
            New notebook
          </Button>
          <Button icon={<UserPlus size={16} />} onClick={() => setJoinOpen(true)}>
            Join with an ID
          </Button>
        </div>
      </section>

      {requests.length > 0 ? (
        <section className="mt-8 rounded-2xl border border-sand bg-cream p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <h2 className="text-lg text-charcoal">
              Access requests <span className="text-muted">({requests.length})</span>
            </h2>
            <span className="text-[11px] uppercase tracking-[0.14em] text-muted">waiting for you</span>
          </div>
          <ul className="mt-4 space-y-2">
            {requests.map((item) => (
              <li
                key={`${item.notebook.id}-${item.request.uid}`}
                className="flex flex-col gap-3 rounded-folio border border-sand/80 bg-ivory/60 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm text-charcoal">
                    <span className="font-medium">{item.request.displayName}</span>{' '}
                    <span className="text-muted">@{item.request.username}</span> wants in to{' '}
                    <span className="font-serif">{item.notebook.title}</span>
                  </p>
                  {item.request.message ? (
                    <p className="mt-0.5 truncate text-xs text-muted">“{item.request.message}”</p>
                  ) : null}
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <Button size="sm" variant="ghost" icon={<X size={13} />} onClick={() => decide(item, 'deny')}>
                    Decline
                  </Button>
                  <Button size="sm" icon={<Check size={13} />} onClick={() => decide(item, 'viewer')}>
                    Viewer
                  </Button>
                  <Button size="sm" variant="primary" onClick={() => decide(item, 'editor')}>
                    Editor
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-8 flex flex-col gap-4 border-b border-sand/80 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1">
          {TABS.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                'rounded-full px-3 py-1.5 text-sm transition-colors',
                tab === item.id ? 'bg-charcoal text-cream' : 'text-muted hover:bg-beige hover:text-charcoal',
              )}
            >
              {item.label}
              {item.id === 'favorites' && favoriteIds.length ? (
                <span className="ml-1.5 text-[11px] opacity-70">{favoriteIds.length}</span>
              ) : null}
            </button>
          ))}
        </div>
        <div className="relative sm:w-64">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search titles, IDs, people"
            className="h-9 pl-9"
            aria-label="Search notebooks"
          />
        </div>
      </section>

      <section className="mt-6">
        {visible.length === 0 ? (
          <EmptyState
            icon={<BookOpen size={22} />}
            title={
              allCards.length === 0
                ? 'No notebooks yet'
                : search
                  ? 'Nothing matches that search'
                  : 'Nothing here yet'
            }
            action={
              allCards.length === 0 ? (
                <Button variant="primary" onClick={() => setCreateOpen(true)} icon={<Plus size={15} />}>
                  Make your first notebook
                </Button>
              ) : undefined
            }
          >
            {allCards.length === 0
              ? 'A notebook is a cover, a stack of pages and a place to put the day.'
              : 'Try another word, or look in a different shelf.'}
          </EmptyState>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-4 lg:gap-x-5">
            {visible.map((card) => (
              <NotebookCard
                key={card.key}
                notebookId={card.notebookId}
                title={card.title}
                publicId={card.publicId}
                coverId={card.coverId}
                updatedAt={card.updatedAt}
                excerpt={card.excerpt}
                role={card.role}
                ownerName={card.ownerName}
                settingsHref={card.settingsHref}
                favorite={favoriteIds.includes(card.notebookId)}
                onToggleFavorite={(next) => {
                  toggleFavorite(profile.uid, card.notebookId, next).catch(toastError);
                }}
              />
            ))}
          </div>
        )}
      </section>

      <CreateNotebookModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <JoinNotebookModal open={joinOpen} onClose={() => setJoinOpen(false)} />
    </div>
  );
}
