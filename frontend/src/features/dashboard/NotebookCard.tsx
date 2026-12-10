import { Link } from 'react-router-dom';
import { Star, Users } from 'lucide-react';
import { getCover } from '../../data/design';
import { cn, classForRole } from '../../utils/cn';
import { formatRelative } from '../../utils/format';
import type { Timestamp } from 'firebase/firestore';

interface NotebookCardProps {
  notebookId: string;
  title: string;
  publicId?: string;
  coverId: string;
  updatedAt: Timestamp | null;
  excerpt?: string;
  role: 'owner' | 'editor' | 'viewer';
  ownerName?: string;
  favorite?: boolean;
  onToggleFavorite?: (next: boolean) => void;
  settingsHref?: string;
}

export function NotebookCard({
  notebookId,
  title,
  publicId,
  coverId,
  updatedAt,
  excerpt,
  role,
  ownerName,
  favorite = false,
  onToggleFavorite,
  settingsHref,
}: NotebookCardProps) {
  const cover = getCover(coverId);

  return (
    <div className="group relative">
      <Link
        to={`/n/${notebookId}`}
        className="block rounded-[12px] p-2 transition-transform duration-200 ease-paper hover:-translate-y-0.5"
        aria-label={`Open ${title}`}
      >
        <div
          className={cn(
            'relative aspect-[3/4] overflow-hidden rounded-[6px] shadow-page transition-shadow duration-200 group-hover:shadow-notebook',
            cover.texture === 'linen' && 'cover-linen',
            cover.texture === 'grain' && 'cover-grain',
          )}
          style={{ background: cover.css }}
        >
          <div className="absolute inset-y-0 left-0 w-[9px] bg-black/15" />
          <div className="absolute inset-x-5 top-5 h-px bg-white/25" />
          <div className="flex h-full flex-col justify-between p-5 pl-7">
            <span className="text-[9px] uppercase tracking-[0.28em]" style={{ color: cover.accent }}>
              folio
            </span>
            <div>
              <p
                className="font-serif text-[20px] leading-[1.25] drop-shadow-sm"
                style={{ color: cover.ink }}
              >
                {title}
              </p>
              <span
                className="mt-3 inline-block h-px w-10"
                style={{ backgroundColor: cover.accent }}
                aria-hidden
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[9px] tracking-[0.14em]" style={{ color: cover.accent }}>
                {publicId ?? ''}
              </span>
              {role !== 'owner' ? (
                <span className="rounded-full bg-black/20 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-white/90">
                  {role}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="px-1 pt-2.5">
          <p className="truncate text-[14px] font-medium text-charcoal">{title}</p>
          <p className="mt-0.5 text-[11px] text-muted">
            {ownerName ? `${ownerName} · ` : ''}
            {formatRelative(updatedAt)}
          </p>
          {excerpt ? <p className="mt-1 line-clamp-2 font-hand text-[16px] leading-snug text-ink/70">{excerpt}</p> : null}
        </div>
      </Link>

      <div className="absolute right-3 top-3 flex items-center gap-1">
        {onToggleFavorite ? (
          <button
            onClick={(event) => {
              event.preventDefault();
              onToggleFavorite(!favorite);
            }}
            aria-label={favorite ? 'Remove from favourites' : 'Add to favourites'}
            className={cn(
              'rounded-full bg-black/20 p-1.5 backdrop-blur-sm transition-colors hover:bg-black/35',
              favorite ? 'text-[#f3d6a2]' : 'text-white/70',
            )}
          >
            <Star size={13} fill={favorite ? 'currentColor' : 'none'} />
          </button>
        ) : null}
        {settingsHref ? (
          <Link
            to={settingsHref}
            onClick={(event) => event.stopPropagation()}
            aria-label="Notebook settings"
            className="rounded-full bg-black/20 p-1.5 text-white/70 backdrop-blur-sm transition-colors hover:bg-black/35 hover:text-white"
          >
            <Users size={13} />
          </Link>
        ) : null}
      </div>

      <span className={cn('absolute bottom-3 right-3 rounded-full px-2 py-0.5 text-[9px] uppercase tracking-wider', classForRole(role), 'bg-cream/90')}>
        {role}
      </span>
    </div>
  );
}
