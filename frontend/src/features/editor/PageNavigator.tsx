import { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Copy, List, Plus, Trash2 } from 'lucide-react';
import { cn } from '../../utils/cn';
import type { Page } from '../../types/models';

interface PageNavigatorProps {
  pages: Page[];
  currentPageId: string | null;
  canEdit: boolean;
  onGoTo: (pageId: string) => void;
  onAdd: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMove: (pageId: string, direction: -1 | 1) => void;
}

export function PageNavigator({
  pages,
  currentPageId,
  canEdit,
  onGoTo,
  onAdd,
  onDuplicate,
  onDelete,
  onMove,
}: PageNavigatorProps) {
  const [listOpen, setListOpen] = useState(false);
  const currentIndex = pages.findIndex((page) => page.id === currentPageId);
  const position = currentIndex < 0 ? 0 : currentIndex;

  return (
    <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-sand bg-cream/95 px-1.5 py-1 shadow-soft backdrop-blur">
      <button
        onClick={() => pages[position - 1] && onGoTo(pages[position - 1].id)}
        disabled={position <= 0}
        className="rounded-full p-1.5 text-muted transition-colors hover:bg-beige hover:text-charcoal disabled:opacity-30"
        aria-label="Previous page"
      >
        <ChevronLeft size={16} />
      </button>

      <div className="relative">
        <button
          onClick={() => setListOpen((value) => !value)}
          className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-charcoal hover:bg-beige"
          aria-label="Page list"
        >
          <span className="font-medium">
            {position + 1} <span className="text-muted">/ {Math.max(pages.length, 1)}</span>
          </span>
          <List size={13} className="text-muted" />
        </button>

        {listOpen ? (
          <>
            <button className="fixed inset-0 z-10 cursor-default" aria-label="Close page list" onClick={() => setListOpen(false)} />
            <div className="absolute bottom-11 left-1/2 z-20 max-h-72 w-64 -translate-x-1/2 overflow-y-auto rounded-xl border border-sand bg-cream p-1.5 shadow-notebook folio-scroll">
              {pages.map((page, index) => (
                <div
                  key={page.id}
                  className={cn(
                    'group flex items-center gap-1 rounded-[6px] px-2 py-1.5 text-xs',
                    page.id === currentPageId ? 'bg-beige text-charcoal' : 'text-muted hover:bg-ivory',
                  )}
                >
                  <button
                    onClick={() => {
                      onGoTo(page.id);
                      setListOpen(false);
                    }}
                    className="flex-1 truncate text-left"
                  >
                    <span className="mr-1.5 font-mono text-[10px] opacity-60">{index + 1}</span>
                    {page.title || `Page ${index + 1}`}
                  </button>
                  {canEdit ? (
                    <span className="flex opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        onClick={() => onMove(page.id, -1)}
                        disabled={index === 0}
                        className="rounded p-0.5 hover:bg-cream disabled:opacity-30"
                        aria-label="Move page up"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        onClick={() => onMove(page.id, 1)}
                        disabled={index === pages.length - 1}
                        className="rounded p-0.5 hover:bg-cream disabled:opacity-30"
                        aria-label="Move page down"
                      >
                        <ArrowDown size={12} />
                      </button>
                    </span>
                  ) : null}
                </div>
              ))}

              {canEdit ? (
                <div className="mt-1 flex items-center gap-1 border-t border-sand pt-1">
                  <button
                    onClick={() => {
                      onAdd();
                      setListOpen(false);
                    }}
                    className="flex flex-1 items-center gap-1 rounded-[6px] px-2 py-1.5 text-xs text-brown hover:bg-ivory"
                  >
                    <Plus size={12} /> New page
                  </button>
                  <button
                    onClick={() => {
                      onDuplicate();
                      setListOpen(false);
                    }}
                    className="rounded-[6px] p-1.5 text-muted hover:bg-ivory hover:text-charcoal"
                    aria-label="Duplicate current page"
                    title="Duplicate current page"
                  >
                    <Copy size={12} />
                  </button>
                  <button
                    onClick={() => {
                      setListOpen(false);
                      onDelete();
                    }}
                    className="rounded-[6px] p-1.5 text-muted hover:bg-ivory hover:text-[#8c352f]"
                    aria-label="Delete current page"
                    title="Delete current page"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ) : null}
            </div>
          </>
        ) : null}
      </div>

      <button
        onClick={() => pages[position + 1] && onGoTo(pages[position + 1].id)}
        disabled={position >= pages.length - 1}
        className="rounded-full p-1.5 text-muted transition-colors hover:bg-beige hover:text-charcoal disabled:opacity-30"
        aria-label="Next page"
      >
        <ChevronRight size={16} />
      </button>

      {canEdit ? (
        <button
          onClick={onAdd}
          className="ml-0.5 rounded-full bg-brown p-1.5 text-cream transition-colors hover:bg-[#6f573f]"
          aria-label="Add a page"
          title="Add a page"
        >
          <Plus size={15} />
        </button>
      ) : null}
    </div>
  );
}
