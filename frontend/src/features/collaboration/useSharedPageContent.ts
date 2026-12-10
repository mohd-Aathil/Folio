import { useEffect, useMemo, useState } from 'react';
import type * as Y from 'yjs';
import { findPage, pagesMap } from './yjsModel';
import { fragmentToHtml, fragmentToPlainText } from '../editor/textSerializer';

export interface SharedPageContent {
  html: string;
  plainText: string;
  objects: Record<string, unknown>[];
}

/** Read-only view of a page that follows live Yjs updates. */
export function useSharedPageContent(doc: Y.Doc | null, pageId: string): SharedPageContent {
  const [tick, setTick] = useState(0);
  const page = useMemo(() => (doc ? findPage(doc, pageId) : null), [doc, pageId, tick]);

  // A page entry can arrive after the component mounts (fresh sync), so watch
  // the page registry as well as the page content.
  useEffect(() => {
    if (!doc) return;
    const registry = pagesMap(doc);
    const bump = () => setTick((value) => value + 1);
    registry.observe(bump);
    return () => registry.unobserve(bump);
  }, [doc]);

  useEffect(() => {
    if (!page) return;
    const bump = () => setTick((value) => value + 1);
    page.text.observeDeep(bump);
    page.objects.observe(bump);
    return () => {
      page.text.unobserveDeep(bump);
      page.objects.unobserve(bump);
    };
  }, [page]);

  const html = useMemo(() => fragmentToHtml(page?.text), [page, tick]);
  const plainText = useMemo(() => fragmentToPlainText(page?.text), [page, tick]);
  const objects = useMemo(
    () => (page ? Array.from(page.objects.values()) : []),
    [page, tick],
  );

  return { html, plainText, objects };
}

/** Plain text for a page, without subscribing to render updates. */
export function pagePlainText(doc: Y.Doc | null, pageId: string): string {
  if (!doc) return '';
  const page = findPage(doc, pageId);
  return page ? fragmentToPlainText(page.text) : '';
}
