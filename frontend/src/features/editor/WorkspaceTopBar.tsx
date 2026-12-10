import { ArrowLeft, BookOpen, Check, CloudOff, Copy, Loader2, Settings, Share2, SlidersHorizontal, Wifi } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar } from '../../components/ui/Avatar';
import { cn, classForRole } from '../../utils/cn';
import type { AwarenessUser } from '../collaboration/yjsModel';
import type { CollabStatus, Notebook, NotebookRole } from '../../types/models';

interface WorkspaceTopBarProps {
  notebook: Notebook | null;
  role: NotebookRole | null;
  status: CollabStatus;
  synced: boolean;
  collaborators: AwarenessUser[];
  onCopyId: () => void;
  copied: boolean;
  onTogglePanel: () => void;
}

function SyncChip({ status, synced }: { status: CollabStatus; synced: boolean }) {
  if (status === 'denied') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d9b3ac] bg-[#fbf0ee] px-2.5 py-1 text-[11px] text-[#8c352f]">
        <CloudOff size={12} /> Live sync refused
      </span>
    );
  }
  if (status === 'unavailable') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-beige/70 px-2.5 py-1 text-[11px] text-muted">
        <CloudOff size={12} /> No sync server
      </span>
    );
  }
  if (status === 'disconnected') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-beige/70 px-2.5 py-1 text-[11px] text-muted">
        <CloudOff size={12} /> Offline · kept on this device
      </span>
    );
  }
  if (!synced) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-cream px-2.5 py-1 text-[11px] text-muted">
        <Loader2 size={12} className="animate-spin" /> Saving…
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-sage/30 bg-[#f3f5ef] px-2.5 py-1 text-[11px] text-sage">
      <Wifi size={12} /> Synced
    </span>
  );
}

export function WorkspaceTopBar({
  notebook,
  role,
  status,
  synced,
  collaborators,
  onCopyId,
  copied,
  onTogglePanel,
}: WorkspaceTopBarProps) {
  return (
    <header className="z-20 flex h-14 shrink-0 items-center gap-3 border-b border-sand/80 bg-ivory/95 px-3 backdrop-blur-sm sm:px-4">
      <Link
        to="/app"
        className="rounded-full p-2 text-muted transition-colors hover:bg-beige hover:text-charcoal"
        aria-label="Back to your journals"
        title="Back to your journals"
      >
        <ArrowLeft size={17} />
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <h1 className="truncate font-serif text-[17px] leading-tight text-charcoal">
            {notebook?.title ?? 'Notebook'}
          </h1>
          {role ? (
            <span className={cn('hidden rounded-full px-1.5 py-0.5 text-[9px] uppercase tracking-wider sm:inline', classForRole(role))}>
              {role}
            </span>
          ) : null}
        </div>
        {notebook ? (
          <button
            onClick={onCopyId}
            className="flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-muted transition-colors hover:text-charcoal"
            title="Copy notebook ID"
          >
            <span className="font-mono">{notebook.publicId}</span>
            {copied ? <Check size={10} /> : <Copy size={10} />}
          </button>
        ) : null}
      </div>

      <div className="hidden sm:block">
        <SyncChip status={status} synced={synced} />
      </div>

      <div className="flex items-center -space-x-2">
        {collaborators.slice(0, 4).map((person) => (
          <Avatar key={person.id} name={person.name} src={person.avatarUrl} size={26} ring />
        ))}
        {collaborators.length > 4 ? (
          <span className="flex h-[26px] items-center rounded-full border border-sand bg-beige px-1.5 text-[10px] text-muted">
            +{collaborators.length - 4}
          </span>
        ) : null}
      </div>

      <div className="flex items-center gap-1">
        <Link
          to={`/n/${notebook?.id ?? ''}/read`}
          className="hidden items-center gap-1.5 rounded-folio px-2.5 py-2 text-[13px] text-muted transition-colors hover:bg-beige hover:text-charcoal sm:inline-flex"
          title="Reading mode"
        >
          <BookOpen size={15} /> <span className="hidden md:inline">Read</span>
        </Link>
        <Link
          to={`/n/${notebook?.id ?? ''}/settings?tab=sharing`}
          className="inline-flex items-center gap-1.5 rounded-folio border border-sand bg-cream px-2.5 py-2 text-[13px] text-charcoal transition-colors hover:bg-beige/70"
          title="Share this notebook"
        >
          <Share2 size={15} /> <span className="hidden md:inline">Share</span>
        </Link>
        <Link
          to={`/n/${notebook?.id ?? ''}/settings`}
          className="hidden rounded-folio p-2 text-muted transition-colors hover:bg-beige hover:text-charcoal sm:inline-flex"
          aria-label="Notebook settings"
          title="Notebook settings"
        >
          <Settings size={16} />
        </Link>
        <button
          onClick={onTogglePanel}
          className="rounded-folio p-2 text-muted transition-colors hover:bg-beige hover:text-charcoal lg:hidden"
          aria-label="Open style panel"
        >
          <SlidersHorizontal size={16} />
        </button>
      </div>
    </header>
  );
}
