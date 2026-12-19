import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { Editor } from '@tiptap/react';
import { Lock, Maximize2, Minus, Plus } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { toastError, useUiStore } from '../../stores/uiStore';
import {
  addPage,
  deletePage,
  duplicatePage,
  reorderPages,
  saveExcerpt,
  updateNotebook,
  updatePageMeta,
  watchNotebook,
  watchPages,
} from '../../services/notebooks';
import { watchMembers } from '../../services/sharing';
import { uploadNotebookImage } from '../../services/storage';
import { useNotebookCollab } from '../collaboration/useNotebookCollab';
import { useNotebookBackup } from '../collaboration/useNotebookBackup';
import { useAwarenessUsers } from '../collaboration/useAwarenessUsers';
import { copyPageArtwork, ensurePage, removeSharedPage } from '../collaboration/yjsModel';
import { getTheme } from '../../data/design';
import { WorkspaceTopBar } from './WorkspaceTopBar';
import { ToolRail } from './ToolRail';
import { ContextPanel } from './ContextPanel';
import { PageSurface } from './PageSurface';
import { PageNavigator } from './PageNavigator';
import { ConfirmDialog } from '../../components/modals/ConfirmDialog';
import { PAGE_HEIGHT, PAGE_WIDTH, type DrawingLayerHandle, type EditorTool, type SelectionInfo } from './types';
import type { Member, Notebook, NotebookRole, Page, PageBackground } from '../../types/models';
import { cn } from '../../utils/cn';

export default function NotebookWorkspace() {
  const { notebookId } = useParams<{ notebookId: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const profile = useAuthStore((s) => s.profile);
  const toast = useUiStore((s) => s.toast);

  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [accessError, setAccessError] = useState(false);
  const [currentPageId, setCurrentPageId] = useState<string | null>(null);
  const [tool, setTool] = useState<EditorTool>('text');
  const [color, setColor] = useState('#40372F');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [highlighterColor, setHighlighterColor] = useState('rgba(240, 214, 132, 0.55)');
  const [highlighterWidth, setHighlighterWidth] = useState(22);
  const [selection, setSelection] = useState<SelectionInfo | null>(null);
  const [activeEditor, setActiveEditor] = useState<Editor | null>(null);
  const [zoom, setZoom] = useState(1);
  const [autoFit, setAutoFit] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [initialContent, setInitialContent] = useState<{ pageId: string; json: unknown } | null>(null);
  const [sharedPagesReady, setSharedPagesReady] = useState(false);

  const drawingRef = useRef<DrawingLayerHandle | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const excerptTimer = useRef<number | null>(null);
  const titleTimer = useRef<number | null>(null);

  const collab = useNotebookCollab(notebookId, profile);
  const collaborators = useAwarenessUsers(collab.provider);

  useEffect(() => {
    if (!notebookId) return;
    const stop = watchNotebook(notebookId, (next) => {
      setNotebook(next);
      if (!next) setAccessError(true);
    });
    return stop;
  }, [notebookId]);

  useEffect(() => {
    if (!notebookId || !profile) return;
    const stop = watchPages(notebookId, setPages);
    return stop;
  }, [notebookId, profile]);

  useEffect(() => {
    if (!notebookId || !profile) return;
    const stop = watchMembers(notebookId, setMembers);
    return stop;
  }, [notebookId, profile]);

  const role: NotebookRole | null = useMemo(() => {
    if (!notebook || !profile) return null;
    if (notebook.ownerId === profile.uid) return 'owner';
    const me = members.find((member) => member.uid === profile.uid);
    return me ? me.role : null;
  }, [notebook, members, profile]);

  const canEdit = role === 'owner' || role === 'editor';
  const isOwner = role === 'owner';

  useNotebookBackup(collab.doc, notebookId, profile?.uid, canEdit);

  /* ---------------------------------------------------------------- */
  /* Current page                                                     */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    if (pages.length === 0) {
      setCurrentPageId(null);
      return;
    }
    const fromUrl = searchParams.get('page');
    if (fromUrl && pages.some((page) => page.id === fromUrl)) {
      if (fromUrl !== currentPageId) setCurrentPageId(fromUrl);
      return;
    }
    if (!currentPageId || !pages.some((page) => page.id === currentPageId)) {
      setCurrentPageId(pages[0].id);
    }
  }, [pages, currentPageId, searchParams]);

  const goToPage = useCallback(
    (pageId: string) => {
      setCurrentPageId(pageId);
      setSearchParams((params) => {
        params.set('page', pageId);
        return params;
      }, { replace: true });
      setSelection(null);
      drawingRef.current?.clearSelection();
    },
    [setSearchParams],
  );

  const currentPage = pages.find((page) => page.id === currentPageId) ?? null;

  // Create the shared page entries in an effect, never during render, so the
  // Yjs observers do not fire while React is rendering.
  useEffect(() => {
    if (!collab.doc || pages.length === 0) {
      setSharedPagesReady(false);
      return;
    }
    pages.forEach((page) => ensurePage(collab.doc!, page.id));
    setSharedPagesReady(true);
  }, [collab.doc, pages]);

  /* ---------------------------------------------------------------- */
  /* Zoom                                                             */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    if (!autoFit) return;
    const element = viewportRef.current;
    if (!element) return;
    const fit = () => {
      const availableWidth = element.clientWidth - 48;
      const availableHeight = element.clientHeight - 48;
      if (availableWidth <= 0 || availableHeight <= 0) return;
      const next = Math.min(availableWidth / PAGE_WIDTH, availableHeight / PAGE_HEIGHT, 1.05);
      setZoom(Number(Math.max(0.35, next).toFixed(2)));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, [autoFit]);

  /* ---------------------------------------------------------------- */
  /* Keyboard and autosave                                            */
  /* ---------------------------------------------------------------- */
  const handleTextChange = useCallback(
    (text: string) => {
      if (!canEdit || !notebook) return;
      if (excerptTimer.current) window.clearTimeout(excerptTimer.current);
      excerptTimer.current = window.setTimeout(() => {
        void saveExcerpt(notebook, text).catch(() => undefined);
      }, 2600);
    },
    [canEdit, notebook],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.closest('input, textarea, select, [contenteditable="true"]') !== null && target !== null;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        if (!canEdit) return;
        event.preventDefault();
        if (event.shiftKey) collab.undoManager?.redo();
        else collab.undoManager?.undo();
        return;
      }
      if (typing) return;
      if (event.key === 'ArrowLeft') {
        const index = pages.findIndex((page) => page.id === currentPageId);
        if (index > 0) goToPage(pages[index - 1].id);
      }
      if (event.key === 'ArrowRight') {
        const index = pages.findIndex((page) => page.id === currentPageId);
        if (index >= 0 && index < pages.length - 1) goToPage(pages[index + 1].id);
      }
      if ((event.key === 'Delete' || event.key === 'Backspace') && canEdit) {
        drawingRef.current?.deleteSelected();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pages, currentPageId, goToPage, collab.undoManager, canEdit]);

  /* ---------------------------------------------------------------- */
  /* Page actions                                                     */
  /* ---------------------------------------------------------------- */
  const addNewPage = async () => {
    if (!notebook || !profile) return;
    try {
      const background = (getTheme(notebook.themeId).defaultBackground ?? 'lined') as PageBackground;
      const page = await addPage(notebook.id, profile.uid, { background });
      // Create the shared page slot before it renders, so no child mutates the
      // document during render just to get a text fragment.
      if (collab.doc) ensurePage(collab.doc, page.id);
      goToPage(page.id);
      setTool('text');
    } catch (error) {
      toastError(error);
    }
  };

  const duplicateCurrentPage = async () => {
    if (!notebook || !profile || !currentPage) return;
    try {
      const page = await duplicatePage(notebook.id, currentPage, profile.uid);
      if (collab.doc) copyPageArtwork(collab.doc, currentPage.id, page.id);
      if (activeEditor) {
        setInitialContent({ pageId: page.id, json: activeEditor.getJSON() });
      }
      goToPage(page.id);
      toast('Page copied.', 'success');
    } catch (error) {
      toastError(error);
    }
  };

  const deleteCurrentPage = async () => {
    if (!currentPage || pages.length <= 1) {
      toast('A notebook needs at least one page.', 'error');
      return;
    }
    try {
      await deletePage(currentPage);
      if (collab.doc) removeSharedPage(collab.doc, currentPage.id);
      const next = pages.filter((page) => page.id !== currentPage.id);
      if (next.length) goToPage(next[Math.min(currentPage.index, next.length - 1)].id);
      setDeleteOpen(false);
      toast('Page removed.', 'success');
    } catch (error) {
      toastError(error);
    }
  };

  const movePage = async (pageId: string, direction: -1 | 1) => {
    if (!notebook) return;
    const index = pages.findIndex((page) => page.id === pageId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= pages.length) return;
    const next = [...pages];
    [next[index], next[target]] = [next[target], next[index]];
    setPages(next);
    try {
      await reorderPages(notebook.id, next);
    } catch (error) {
      toastError(error);
    }
  };

  const changePageTitle = (title: string) => {
    if (!currentPage) return;
    setPages((current) => current.map((page) => (page.id === currentPage.id ? { ...page, title } : page)));
    if (titleTimer.current) window.clearTimeout(titleTimer.current);
    titleTimer.current = window.setTimeout(() => {
      void updatePageMeta(currentPage, { title }).catch((error) => toastError(error));
    }, 700);
  };

  const changePageBackground = (background: PageBackground) => {
    if (!currentPage) return;
    setPages((current) => current.map((page) => (page.id === currentPage.id ? { ...page, background } : page)));
    void updatePageMeta(currentPage, { background }).catch((error) => toastError(error));
  };

  const changeDefaultFont = (fontFamily: string) => {
    if (!notebook || !isOwner) return;
    void updateNotebook(notebook, {
      settings: { ...notebook.settings, defaultFont: fontFamily },
    }).catch((error) => toastError(error));
  };

  /* ---------------------------------------------------------------- */
  /* Images                                                           */
  /* ---------------------------------------------------------------- */
  const pickImage = () => fileRef.current?.click();

  const onImageChosen = async (file: File | undefined) => {
    if (!file || !notebook) return;
    try {
      const url = await uploadNotebookImage(notebook.id, file);
      await drawingRef.current?.addImage(url);
      setTool('select');
    } catch (error) {
      toastError(error);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const copyId = async () => {
    if (!notebook) return;
    try {
      await navigator.clipboard.writeText(notebook.publicId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
      toast('Notebook ID copied.', 'success');
    } catch {
      toast(notebook.publicId, 'info');
    }
  };

  const handleSelectTool = (next: EditorTool) => {
    setTool(next);
    if (next !== 'select') drawingRef.current?.clearSelection();
  };

  /* ---------------------------------------------------------------- */
  /* Gates                                                            */
  /* ---------------------------------------------------------------- */
  if (accessError) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-ivory px-6">
        <div className="max-w-sm text-center">
          <Lock size={22} className="mx-auto text-muted" />
          <h1 className="mt-4 text-2xl text-charcoal">This notebook is closed</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            You are not a member of this notebook, or your access was removed. If someone shared the ID
            with you, ask them to approve your request.
          </p>
          <Link
            to="/app"
            className="mt-6 inline-flex h-10 items-center rounded-folio border border-brown/80 bg-brown px-4 text-sm text-cream hover:bg-[#6f573f]"
          >
            Back to my journals
          </Link>
        </div>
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

  const theme = getTheme(notebook.themeId);
  const fontFamily = notebook.settings.defaultFont || 'Caveat';

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ivory">
      <WorkspaceTopBar
        notebook={notebook}
        role={role}
        status={collab.status}
        synced={collab.synced}
        collaborators={collaborators}
        onCopyId={copyId}
        copied={copied}
        onTogglePanel={() => setPanelOpen((value) => !value)}
      />

      <div className="relative flex flex-1 overflow-hidden">
        <div className="absolute left-3 top-4 z-20 hidden md:block">
          <ToolRail
            tool={tool}
            canEdit={canEdit}
            onSelectTool={handleSelectTool}
            onPickImage={pickImage}
            onUndo={() => collab.undoManager?.undo()}
            onRedo={() => collab.undoManager?.redo()}
            onShape={() => {
              drawingRef.current?.addShape('rect');
              setTool('select');
            }}
          />
        </div>

        <div ref={viewportRef} className="relative flex-1 overflow-auto folio-scroll">
          <div className="flex min-h-full justify-center px-3 pb-40 pt-6 sm:px-6 md:ml-16 md:pb-24 lg:mr-0 lg:pr-[292px]">
            {currentPage && collab.doc && sharedPagesReady ? (
              <div className="animate-fade-rise">
                <PageSurface
                  page={currentPage}
                  themeId={notebook.themeId}
                  fontFamily={fontFamily}
                  mode="edit"
                  editable={canEdit}
                  doc={collab.doc}
                  tool={tool}
                  color={color}
                  strokeWidth={strokeWidth}
                  highlighterColor={highlighterColor}
                  highlighterWidth={highlighterWidth}
                  zoom={zoom}
                  provider={collab.provider}
                  user={profile}
                  drawingRef={drawingRef}
                  onSelection={setSelection}
                  onEditorReady={setActiveEditor}
                  onTextChange={handleTextChange}
                  initialContent={
                    initialContent && initialContent.pageId === currentPage.id
                      ? (initialContent.json as never)
                      : null
                  }
                />
              </div>
            ) : (
              <div className="flex w-full max-w-2xl items-center justify-center py-24 text-sm text-muted">
                Opening the page…
              </div>
            )}
          </div>

          <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex justify-center md:bottom-4">
            <PageNavigator
              pages={pages}
              currentPageId={currentPageId}
              canEdit={canEdit}
              onGoTo={goToPage}
              onAdd={addNewPage}
              onDuplicate={duplicateCurrentPage}
              onDelete={() => setDeleteOpen(true)}
              onMove={(pageId, direction) => void movePage(pageId, direction)}
            />
          </div>

          <div className="fixed inset-x-0 bottom-16 z-20 flex justify-center px-4 md:hidden">
            <ToolRail
              tool={tool}
              canEdit={canEdit}
              onSelectTool={handleSelectTool}
              onPickImage={pickImage}
              onUndo={() => collab.undoManager?.undo()}
              onRedo={() => collab.undoManager?.redo()}
              onShape={() => {
                drawingRef.current?.addShape('rect');
                setTool('select');
              }}
            />
          </div>

          <div className="fixed bottom-4 left-3 z-20 hidden items-center gap-0.5 rounded-full border border-sand bg-cream/95 px-1 py-1 shadow-soft backdrop-blur lg:flex">
            <button
              onClick={() => {
                setAutoFit(false);
                setZoom((value) => Math.max(0.35, Number((value - 0.1).toFixed(2))));
              }}
              className="rounded-full p-1.5 text-muted hover:bg-beige hover:text-charcoal"
              aria-label="Zoom out"
            >
              <Minus size={13} />
            </button>
            <span className="w-9 text-center text-[11px] text-muted">{Math.round(zoom * 100)}%</span>
            <button
              onClick={() => {
                setAutoFit(false);
                setZoom((value) => Math.min(1.6, Number((value + 0.1).toFixed(2))));
              }}
              className="rounded-full p-1.5 text-muted hover:bg-beige hover:text-charcoal"
              aria-label="Zoom in"
            >
              <Plus size={13} />
            </button>
            <button
              onClick={() => setAutoFit(true)}
              className={cn(
                'rounded-full p-1.5 text-muted hover:bg-beige hover:text-charcoal',
                autoFit && 'text-brown',
              )}
              aria-label="Fit the page to the window"
              title="Fit page"
            >
              <Maximize2 size={13} />
            </button>
          </div>
        </div>

        <aside
          className={cn(
            'z-30 w-[286px] shrink-0 border-l border-sand bg-cream lg:static lg:block',
            panelOpen
              ? 'fixed bottom-0 right-0 top-14 block shadow-notebook'
              : 'hidden lg:block',
          )}
        >
          <ContextPanel
            page={currentPage}
            theme={theme}
            editor={activeEditor}
            tool={tool}
            canEdit={canEdit}
            isOwner={isOwner}
            selection={selection}
            color={color}
            onColor={setColor}
            strokeWidth={strokeWidth}
            onStrokeWidth={setStrokeWidth}
            highlighterColor={highlighterColor}
            onHighlighterColor={setHighlighterColor}
            highlighterWidth={highlighterWidth}
            onHighlighterWidth={setHighlighterWidth}
            fontFamily={fontFamily}
            defaultFont={fontFamily}
            onDefaultFont={changeDefaultFont}
            drawingRef={drawingRef}
            onPageTitle={changePageTitle}
            onPageBackground={changePageBackground}
            onDuplicatePage={duplicateCurrentPage}
            onDeletePage={() => setDeleteOpen(true)}
            onSticker={(emoji) => {
              drawingRef.current?.addSticker(emoji);
              setTool('select');
            }}
            onPickImage={pickImage}
          />
        </aside>

        {panelOpen ? (
          <button
            className="fixed inset-0 z-20 bg-charcoal/20 lg:hidden"
            aria-label="Close style panel"
            onClick={() => setPanelOpen(false)}
          />
        ) : null}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => void onImageChosen(event.target.files?.[0])}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this page?"
        description="The page and everything on it will be removed for everyone in this notebook."
        confirmLabel="Delete page"
        tone="danger"
        onConfirm={deleteCurrentPage}
        onClose={() => setDeleteOpen(false)}
      />

      {role === null && !accessError ? (
        <button
          onClick={() => navigate('/app')}
          className="fixed bottom-4 right-4 z-40 rounded-full border border-sand bg-cream px-3 py-1.5 text-xs text-muted shadow-soft hover:text-charcoal"
        >
          Check my access
        </button>
      ) : null}
    </div>
  );
}
