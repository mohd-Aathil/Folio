import * as Y from 'yjs';

/**
 * Shared page model.
 *
 * One Yjs document holds a whole notebook: pages -> { text, objects }.
 * That gives one WebSocket per notebook instead of one per page, and keeps the
 * editor, the reading view and the page-flip viewer on the same data.
 */
export const LOCAL_ORIGIN = 'folio-local';
export const ROOT_PAGES = 'pages';
export const PAGE_TEXT = 'text';
export const PAGE_OBJECTS = 'objects';

export interface SharedPage {
  id: string;
  map: Y.Map<unknown>;
  text: Y.XmlFragment;
  objects: Y.Map<Record<string, unknown>>;
}

export function pagesMap(doc: Y.Doc): Y.Map<Y.Map<unknown>> {
  return doc.getMap<Y.Map<unknown>>(ROOT_PAGES);
}

function toShared(id: string, map: Y.Map<unknown>): SharedPage {
  const text = map.get(PAGE_TEXT) as Y.XmlFragment;
  const objects = map.get(PAGE_OBJECTS) as Y.Map<Record<string, unknown>>;
  return { id, map, text, objects };
}

/** Creates the shared page entry on first use. Safe when two clients race. */
export function ensurePage(doc: Y.Doc, pageId: string): SharedPage {
  const pages = pagesMap(doc);
  let map = pages.get(pageId);

  if (!map) {
    map = new Y.Map<unknown>();
    doc.transact(() => pages.set(pageId, map as Y.Map<unknown>), LOCAL_ORIGIN);
  }
  if (!(map.get(PAGE_TEXT) instanceof Y.XmlFragment)) {
    const fragment = new Y.XmlFragment();
    doc.transact(() => map!.set(PAGE_TEXT, fragment), LOCAL_ORIGIN);
  }
  if (!(map.get(PAGE_OBJECTS) instanceof Y.Map)) {
    const objects = new Y.Map<Record<string, unknown>>();
    doc.transact(() => map!.set(PAGE_OBJECTS, objects), LOCAL_ORIGIN);
  }
  return toShared(pageId, map);
}

export function findPage(doc: Y.Doc, pageId: string): SharedPage | null {
  const map = pagesMap(doc).get(pageId);
  if (!map) return null;
  return toShared(pageId, map);
}

export function removeSharedPage(doc: Y.Doc, pageId: string): void {
  const pages = pagesMap(doc);
  doc.transact(() => pages.delete(pageId), LOCAL_ORIGIN);
}

/**
 * Copies the canvas artwork of a page into a new page id.
 * Text is copied by the editor, which owns the rich-text schema.
 */
export function copyPageArtwork(doc: Y.Doc, fromPageId: string, toPageId: string): void {
  const source = findPage(doc, fromPageId);
  const target = ensurePage(doc, toPageId);
  if (!source) return;
  doc.transact(() => {
    const entries: Array<[string, Record<string, unknown>]> = [];
    source.objects.forEach((value, key) => {
      const id = `${key.split('~')[0]}~${toPageId.slice(0, 8)}~${Math.random().toString(36).slice(2, 7)}`;
      entries.push([id, { ...JSON.parse(JSON.stringify(value)), folioId: id }]);
    });
    entries.forEach(([key, value]) => target.objects.set(key, value));
  }, LOCAL_ORIGIN);
}

export interface AwarenessUser {
  id: string;
  name: string;
  color: string;
  avatarUrl: string | null;
}

export function readAwarenessUsers(states: Map<number, Record<string, unknown>>): AwarenessUser[] {
  const seen = new Set<string>();
  const users: AwarenessUser[] = [];
  states.forEach((state) => {
    const user = state.user as AwarenessUser | undefined;
    if (!user || !user.id || seen.has(user.id)) return;
    seen.add(user.id);
    users.push(user);
  });
  return users;
}
