import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import HTMLFlipBook from 'react-pageflip';
import { ArrowLeft, Maximize, PenLine, Printer } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { watchMembers } from '../../services/sharing';
import { watchNotebook, watchPages } from '../../services/notebooks';
import { useNotebookCollab } from '../collaboration/useNotebookCollab';
import { PageSurface } from '../editor/PageSurface';
import { PAGE_HEIGHT, PAGE_WIDTH } from '../editor/types';
import type { Member, Notebook, NotebookRole, Page } from '../../types/models';

interface FlipBookRef {
  pageFlip: () => {
    flipNext: () => void;
    flipPrev: () => void;
  };
}

export default function ReadingPage() {
  const { notebookId } = useParams<{ notebookId: string }>();
  const profile = useAuthStore((s) => s.profile);
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [denied, setDenied] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [printing, setPrinting] = useState(false);
  const [portrait, setPortrait] = useState(() => window.innerWidth < 900);
  const bookRef = useRef<FlipBookRef | null>(null);

  const collab = useNotebookCollab(notebookId, profile);

  useEffect(() => {
    if (!notebookId) return;
    return watchNotebook(notebookId, (next) => {
      setNotebook(next);
      if (!next) setDenied(true);
    });
  }, [notebookId]);

  useEffect(() => {
    if (!notebookId) return;
    return watchPages(notebookId, setPages);
  }, [notebookId]);

  useEffect(() => {
    if (!notebookId) return;
    return watchMembers(notebookId, setMembers);
  }, [notebookId]);

  useEffect(() => {
    const onResize = () => setPortrait(window.innerWidth < 900);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') bookRef.current?.pageFlip().flipNext();
      if (event.key === 'ArrowLeft') bookRef.current?.pageFlip().flipPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const after = () => setPrinting(false);
    window.addEventListener('afterprint', after);
    return () => window.removeEventListener('afterprint', after);
  }, []);

  const role: NotebookRole | null = useMemo(() => {
    if (!notebook || !profile) return null;
    if (notebook.ownerId === profile.uid) return 'owner';
    return members.find((member) => member.uid === profile.uid)?.role ?? null;
  }, [notebook, members, profile]);

  const canEdit = role === 'owner' || role === 'editor';

  const size = useMemo(() => {
    if (portrait) {
      const width = Math.min(window.innerWidth - 32, 470);
      return { width: Math.floor(width), height: Math.floor(width / (PAGE_WIDTH / PAGE_HEIGHT)) };
    }
    const height = Math.min(window.innerHeight - 190, 780);
    const width = height * (PAGE_WIDTH / PAGE_HEIGHT);
    return { width: Math.floor(width), height: Math.floor(height) };
  }, [portrait]);

  const zoom = size.width / PAGE_WIDTH;

  const printPages = () => {
    setPrinting(true);
    window.setTimeout(() => window.print(), 400);
  };

  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen().catch(() => undefined);
  };

  if (denied) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-6 text-center">
        <div>
          <h1 className="text-2xl text-charcoal">This notebook is closed</h1>
          <p className="mt-2 text-sm text-muted">You do not have access to read these pages.</p>
          <Link to="/app" className="mt-5 inline-flex text-sm text-brown underline underline-offset-4">
            Back to my journals
          </Link>
        </div>
      </div>
    );
  }

  if (printing) {
    return (
      <div className="bg-white">
        {pages.map((page) => (
          <div key={page.id} className="print-page flex justify-center py-4">
            <PageSurface
              page={page}
              themeId={notebook?.themeId ?? 'morning-milk'}
              fontFamily={notebook?.settings.defaultFont ?? 'Caveat'}
              mode="read"
              editable={false}
              doc={collab.doc}
              tool="select"
              color="#40372F"
              strokeWidth={2}
              highlighterColor=""
              highlighterWidth={0}
              zoom={0.85}
              provider={null}
              user={null}
            />
          </div>
        ))}
      </div>
    );
  }

  if (!notebook) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-ivory">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-brown/70 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#efe7d9]">
      <header className="no-print flex h-14 shrink-0 items-center gap-3 px-4">
        <Link
          to={canEdit ? `/n/${notebook.id}` : '/app'}
          className="rounded-full p-2 text-muted transition-colors hover:bg-white/60 hover:text-charcoal"
          aria-label={canEdit ? 'Back to the editor' : 'Back to my journals'}
        >
          <ArrowLeft size={17} />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-serif text-[17px] text-charcoal">{notebook.title}</h1>
          <p className="text-[10px] uppercase tracking-[0.18em] text-muted">
            {pages[pageIndex]?.title || `Page ${pageIndex + 1}`}
            {role === 'viewer' ? ' · read only' : ''}
          </p>
        </div>
        <span className="hidden text-xs text-muted sm:inline">
          {pageIndex + 1} / {Math.max(pages.length, 1)}
        </span>
        {canEdit ? (
          <Link
            to={`/n/${notebook.id}`}
            className="inline-flex items-center gap-1.5 rounded-folio border border-black/10 bg-white/60 px-2.5 py-1.5 text-[13px] text-charcoal hover:bg-white"
          >
            <PenLine size={14} /> Edit
          </Link>
        ) : null}
        <button
          onClick={printPages}
          className="rounded-full p-2 text-muted hover:bg-white/60 hover:text-charcoal"
          aria-label="Print or save as PDF"
          title="Print / save as PDF"
        >
          <Printer size={16} />
        </button>
        <button
          onClick={fullscreen}
          className="rounded-full p-2 text-muted hover:bg-white/60 hover:text-charcoal"
          aria-label="Full screen"
          title="Full screen"
        >
          <Maximize size={16} />
        </button>
      </header>

      <main className="flex flex-1 items-center justify-center px-2 pb-10">
        {pages.length === 0 ? (
          <p className="text-sm text-muted">This notebook has no pages yet.</p>
        ) : (
          <div className="drop-shadow-[0_28px_50px_rgba(64,55,47,0.35)]">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            <HTMLFlipBook
              ref={bookRef as any}
              width={size.width}
              height={size.height}
              size="fixed"
              minWidth={280}
              maxWidth={900}
              minHeight={360}
              maxHeight={1200}
              usePortrait={portrait}
              showCover={false}
              drawShadow
              maxShadowOpacity={0.4}
              flippingTime={680}
              mobileScrollSupport
              className="folio-book"
              onFlip={(event: { data: number }) => setPageIndex(event.data)}
            >
              {pages.map((page) => (
                <div key={page.id} className="overflow-hidden bg-[#f7f2e8]">
                  <PageSurface
                    page={page}
                    themeId={notebook.themeId}
                    fontFamily={notebook.settings.defaultFont ?? 'Caveat'}
                    mode="read"
                    editable={false}
                    doc={collab.doc}
                    tool="select"
                    color="#40372F"
                    strokeWidth={2}
                    highlighterColor=""
                    highlighterWidth={0}
                    zoom={zoom}
                    provider={null}
                    user={null}
                  />
                </div>
              ))}
            </HTMLFlipBook>
          </div>
        )}
      </main>

      <footer className="no-print flex items-center justify-center gap-4 pb-5 text-[11px] uppercase tracking-[0.16em] text-muted">
        <button onClick={() => bookRef.current?.pageFlip().flipPrev()} className="hover:text-charcoal">
          Prev
        </button>
        <span>
          {pageIndex + 1} / {Math.max(pages.length, 1)}
        </span>
        <button onClick={() => bookRef.current?.pageFlip().flipNext()} className="hover:text-charcoal">
          Next
        </button>
      </footer>
    </div>
  );
}
