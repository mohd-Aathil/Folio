import type { Ref, RefObject } from 'react';
import type { JSONContent } from '@tiptap/core';
import type { HocuspocusProvider } from '@hocuspocus/provider';
import type { Editor } from '@tiptap/react';
import type * as Y from 'yjs';
import { cn } from '../../utils/cn';
import { getTheme, type ThemeDesign } from '../../data/design';
import { RichTextLayer } from './RichTextLayer';
import { DrawingLayer } from './DrawingLayer';
import { PageArtwork } from './PageArtwork';
import { PAGE_HEIGHT, PAGE_WIDTH, type DrawingLayerHandle, type EditorTool, type SelectionInfo } from './types';
import { useSharedPageContent } from '../collaboration/useSharedPageContent';
import type { AppUser, Page } from '../../types/models';

const BACKGROUND_CLASS: Record<string, string> = {
  lined: 'paper-lined',
  dotted: 'paper-dotted',
  grid: 'paper-grid',
  graph: 'paper-graph',
  blank: 'paper',
};

export interface PageSurfaceProps {
  page: Page;
  themeId: string;
  fontFamily: string;
  mode: 'edit' | 'read';
  editable: boolean;
  doc: Y.Doc | null;
  tool: EditorTool;
  color: string;
  strokeWidth: number;
  highlighterColor: string;
  highlighterWidth: number;
  zoom: number;
  provider: HocuspocusProvider | null;
  user: AppUser | null;
  drawingRef?: RefObject<DrawingLayerHandle | null>;
  onSelection?: (selection: SelectionInfo | null) => void;
  onEditorReady?: (editor: Editor | null) => void;
  onTextChange?: (text: string) => void;
  initialContent?: JSONContent | null;
}

/**
 * The single page renderer. Editing, reading, page flip and print all mount
 * this component with a different mode, so the page looks the same everywhere.
 */
export function PageSurface({
  page,
  themeId,
  fontFamily,
  mode,
  editable,
  doc,
  tool,
  color,
  strokeWidth,
  highlighterColor,
  highlighterWidth,
  zoom,
  provider,
  user,
  drawingRef,
  onSelection,
  onEditorReady,
  onTextChange,
  initialContent,
}: PageSurfaceProps) {
  const theme: ThemeDesign = getTheme(themeId);
  const width = PAGE_WIDTH * zoom;
  const height = PAGE_HEIGHT * zoom;
  const isEdit = mode === 'edit';
  const content = useSharedPageContent(doc, page.id);

  return (
    <div
      className="relative select-none overflow-hidden rounded-[4px] shadow-page page-edge"
      style={{ width, height, backgroundColor: theme.paper, color: theme.ink }}
      data-page-id={page.id}
    >
      <div
        className={cn('pointer-events-none absolute inset-0', BACKGROUND_CLASS[page.background] ?? 'paper')}
        style={{ ['--ruling' as string]: theme.ruling }}
      />
      <div className="pointer-events-none absolute inset-0 page-spine" />

      {isEdit ? (
        <>
          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{ width: PAGE_WIDTH, height: PAGE_HEIGHT, transform: `scale(${zoom})` }}
          >
            <div className="absolute inset-0 px-[64px] pb-[56px] pt-[60px]">
              {doc ? (
                <RichTextLayer
                  key={page.id}
                  doc={doc}
                  pageId={page.id}
                  editable={editable && tool === 'text'}
                  fontFamily={fontFamily}
                  provider={provider}
                  user={user}
                  onEditorReady={onEditorReady}
                  onTextChange={onTextChange}
                  initialContent={initialContent}
                />
              ) : null}
            </div>
          </div>
          {doc && drawingRef ? (
            <DrawingLayer
              key={page.id}
              ref={drawingRef as unknown as Ref<DrawingLayerHandle>}
              doc={doc}
              pageId={page.id}
              tool={tool}
              color={color}
              strokeWidth={strokeWidth}
              highlighterColor={highlighterColor}
              highlighterWidth={highlighterWidth}
              zoom={zoom}
              pageWidth={PAGE_WIDTH}
              pageHeight={PAGE_HEIGHT}
              editable={editable}
              onSelection={onSelection ?? (() => undefined)}
            />
          ) : null}
        </>
      ) : (
        <>
          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{
              width: PAGE_WIDTH,
              height: PAGE_HEIGHT,
              transform: `scale(${zoom})`,
              fontFamily: `'${fontFamily}', cursive`,
            }}
          >
            <div className="absolute inset-0 px-[64px] pb-[56px] pt-[60px]">
              {content.html ? (
                <div className="folio-prose" dangerouslySetInnerHTML={{ __html: content.html }} />
              ) : (
                <p className="folio-prose text-muted/50">This page is still empty.</p>
              )}
            </div>
          </div>
          <PageArtwork objects={content.objects} pageWidth={PAGE_WIDTH} pageHeight={PAGE_HEIGHT} />
        </>
      )}
    </div>
  );
}
