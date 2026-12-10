import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import {
  Canvas,
  Ellipse,
  FabricImage,
  FabricText,
  Line,
  PencilBrush,
  Rect,
  Triangle,
  util,
  type FabricObject,
} from 'fabric';
import type * as Y from 'yjs';
import { LOCAL_ORIGIN, ensurePage } from '../collaboration/yjsModel';
import { createId } from '../../utils/ids';
import type { DrawingLayerHandle, EditorTool, SelectionInfo } from './types';

type FolioObject = FabricObject & { folioId?: string };

interface DrawingLayerProps {
  doc: Y.Doc;
  pageId: string;
  tool: EditorTool;
  color: string;
  strokeWidth: number;
  highlighterColor: string;
  highlighterWidth: number;
  zoom: number;
  pageWidth: number;
  pageHeight: number;
  editable: boolean;
  onSelection: (selection: SelectionInfo | null) => void;
}

function selectionOf(object: FolioObject | null): SelectionInfo | null {
  if (!object) return null;
  return {
    id: object.folioId ?? '',
    type: object.type ?? 'object',
    width: Math.round((object.width ?? 0) * (object.scaleX ?? 1)),
    height: Math.round((object.height ?? 0) * (object.scaleY ?? 1)),
    angle: Math.round(object.angle ?? 0),
    opacity: Math.round((object.opacity ?? 1) * 100),
    isImage: String(object.type ?? '').toLowerCase().includes('image'),
  };
}

export const DrawingLayer = forwardRef<DrawingLayerHandle, DrawingLayerProps>(function DrawingLayer(
  {
    doc,
    pageId,
    tool,
    color,
    strokeWidth,
    highlighterColor,
    highlighterWidth,
    zoom,
    pageWidth,
    pageHeight,
    editable,
    onSelection,
  },
  ref,
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<Canvas | null>(null);
  const objectsRef = useRef<Y.Map<Record<string, unknown>> | null>(null);
  const registryRef = useRef<Map<string, string>>(new Map());
  const persistRef = useRef<(object: FolioObject) => void>(() => {});
  const remoteDepthRef = useRef(0);
  const toolRef = useRef(tool);
  toolRef.current = tool;

  /* ---------------------------------------------------------------- */
  /* Canvas lifecycle and shared-object sync                           */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const element = document.createElement('canvas');
    container.appendChild(element);

    const canvas = new Canvas(element, {
      selection: true,
      preserveObjectStacking: true,
      backgroundColor: 'transparent',
      uniformScaling: false,
      controlsAboveOverlay: true,
    });
    canvas.setDimensions({ width: pageWidth * zoom, height: pageHeight * zoom });
    canvas.setZoom(zoom);

    const page = ensurePage(doc, pageId);
    const objects = page.objects;
    canvasRef.current = canvas;
    objectsRef.current = objects;
    registryRef.current = new Map();

    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>).__folioCanvas = canvas;
    }

    const markRemote = <T,>(fn: () => T): T => {
      remoteDepthRef.current += 1;
      try {
        return fn();
      } finally {
        remoteDepthRef.current -= 1;
      }
    };

    const persist = (object: FolioObject) => {
      if (!editable || remoteDepthRef.current > 0) return;
      if (!object.folioId) object.folioId = createId('o-');
      const serialised = object.toObject(['folioId']) as Record<string, unknown>;
      const key = object.folioId;
      registryRef.current.set(key, JSON.stringify(serialised));
      doc.transact(() => objects.set(key, serialised), LOCAL_ORIGIN);
    };
    // Toolbar actions add objects while the canvas is not firing a user event;
    // keep a handle so they can persist explicitly.
    persistRef.current = persist;

    const upsertFromShared = async (id: string) => {
      const data = objects.get(id);
      if (!data) return;
      const serialised = JSON.stringify(data);
      if (registryRef.current.get(id) === serialised && canvas.getObjects().some((o) => (o as FolioObject).folioId === id)) {
        return;
      }
      markRemote(() => {
        canvas.getObjects().forEach((candidate) => {
          if ((candidate as FolioObject).folioId === id) canvas.remove(candidate);
        });
      });
      try {
        const [enlivened] = await util.enlivenObjects<FabricObject>([data]);
        if (!enlivened || canvasRef.current !== canvas) return;
        markRemote(() => {
          (enlivened as FolioObject).folioId = id;
          canvas.add(enlivened);
          registryRef.current.set(id, serialised);
          canvas.requestRenderAll();
        });
      } catch (error) {
        console.warn('Could not rebuild a page object', error);
      }
    };

    const removeFromCanvas = (id: string) => {
      markRemote(() => {
        canvas.getObjects().forEach((candidate) => {
          if ((candidate as FolioObject).folioId === id) canvas.remove(candidate);
        });
      });
      registryRef.current.delete(id);
      canvas.requestRenderAll();
    };

    canvas.on('object:added', (event) => persist(event.target as FolioObject));
    canvas.on('object:modified', (event) => persist(event.target as FolioObject));
    canvas.on('object:removed', (event) => {
      if (!editable || remoteDepthRef.current > 0) return;
      const id = (event.target as FolioObject).folioId;
      if (!id) return;
      registryRef.current.delete(id);
      doc.transact(() => objects.delete(id), LOCAL_ORIGIN);
    });

    const updateSelection = () => {
      const active = canvas.getActiveObject() as FolioObject | null;
      onSelection(selectionOf(active));
    };
    canvas.on('selection:created', updateSelection);
    canvas.on('selection:updated', updateSelection);
    canvas.on('selection:cleared', () => onSelection(null));

    // Existing content (local cache first, then the server sync).
    objects.forEach((_value, key) => {
      void upsertFromShared(key);
    });

    const observer = (event: Y.YMapEvent<Record<string, unknown>>, transaction: Y.Transaction) => {
      if (transaction.origin === LOCAL_ORIGIN) return;
      event.changes.keys.forEach((change, key) => {
        if (change.action === 'delete') removeFromCanvas(key);
        else void upsertFromShared(key);
      });
    };
    objects.observe(observer);

    return () => {
      objects.unobserve(observer);
      persistRef.current = () => {};
      canvasRef.current = null;
      objectsRef.current = null;
      registryRef.current = new Map();
      void canvas.dispose();
      container.innerHTML = '';
    };
  }, [doc, pageId, pageWidth, pageHeight, editable, onSelection]);

  /* ---------------------------------------------------------------- */
  /* Zoom                                                              */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setDimensions({ width: pageWidth * zoom, height: pageHeight * zoom });
    canvas.setZoom(zoom);
    canvas.requestRenderAll();
  }, [zoom, pageWidth, pageHeight]);

  /* ---------------------------------------------------------------- */
  /* Tool behaviour                                                    */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const drawing = tool === 'pen' || tool === 'pencil' || tool === 'highlighter' || tool === 'sticker';

    canvas.isDrawingMode = editable && (tool === 'pen' || tool === 'pencil' || tool === 'highlighter');
    canvas.selection = editable && tool === 'select';
    canvas.skipTargetFind = !editable || tool === 'eraser' || canvas.isDrawingMode;
    canvas.defaultCursor =
      tool === 'eraser' ? 'crosshair' : tool === 'text' ? 'text' : canvas.isDrawingMode ? 'crosshair' : 'default';

    if (canvas.isDrawingMode) {
      const brush = new PencilBrush(canvas);
      if (tool === 'highlighter') {
        brush.color = highlighterColor;
        brush.width = highlighterWidth;
      } else if (tool === 'pencil') {
        brush.color = color;
        brush.width = Math.max(1, strokeWidth * 0.6);
      } else {
        brush.color = color;
        brush.width = strokeWidth;
      }
      canvas.freeDrawingBrush = brush;
    }

    if (!drawing) {
      canvas.discardActiveObject();
      canvas.requestRenderAll();
      onSelection(null);
    }
  }, [tool, color, strokeWidth, highlighterColor, highlighterWidth, editable, onSelection]);

  /* ---------------------------------------------------------------- */
  /* Eraser: remove every object the pointer touches                   */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !editable || tool !== 'eraser') return;

    let erasing = false;
    const eraseAt = (event: Event & { clientX: number; clientY: number }) => {
      const point = canvas.getScenePoint(event as unknown as MouseEvent);
      [...canvas.getObjects()].forEach((object) => {
        if (object.containsPoint(point)) canvas.remove(object);
      });
      canvas.requestRenderAll();
    };

    const onDown = (event: Event & { clientX: number; clientY: number }) => {
      erasing = true;
      eraseAt(event);
    };
    const onMove = (event: Event & { clientX: number; clientY: number; buttons?: number }) => {
      if (erasing && (event.buttons ?? 1) > 0) eraseAt(event);
    };
    const onUp = () => {
      erasing = false;
    };

    canvas.on('mouse:down', onDown as never);
    canvas.on('mouse:move', onMove as never);
    canvas.on('mouse:up', onUp as never);
    return () => {
      canvas.off('mouse:down', onDown as never);
      canvas.off('mouse:move', onMove as never);
      canvas.off('mouse:up', onUp as never);
    };
  }, [tool, editable]);

  /* ---------------------------------------------------------------- */
  /* Imperative API used by the toolbars                               */
  /* ---------------------------------------------------------------- */
  useImperativeHandle(
    ref,
    (): DrawingLayerHandle => ({
      async addImage(src: string) {
        const canvas = canvasRef.current;
        if (!canvas) return;
        try {
          const image = await FabricImage.fromURL(src, { crossOrigin: 'anonymous' });
          const maxWidth = pageWidth * 0.55;
          const scale = Math.min(1, maxWidth / (image.width || maxWidth));
          image.scale(scale);
          const offset = (canvas.getObjects().length % 5) * 22;
          image.set({
            left: pageWidth * 0.2 + offset,
            top: pageHeight * 0.25 + offset,
            angle: (canvas.getObjects().length % 3) * -1.5,
          });
          canvas.add(image);
          persistRef.current(image as FolioObject);
          canvas.setActiveObject(image);
          canvas.requestRenderAll();
          onSelection(selectionOf(image as FolioObject));
        } catch (error) {
          console.warn('The image could not be placed', error);
        }
      },
      addShape(kind) {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const common = {
          left: pageWidth * 0.3,
          top: pageHeight * 0.3,
          fill: 'transparent',
          stroke: color,
          strokeWidth,
          rx: kind === 'rect' ? 8 : 0,
          ry: kind === 'rect' ? 8 : 0,
        };
        const shape =
          kind === 'ellipse'
            ? new Ellipse({ ...common, rx: 90, ry: 70 })
            : kind === 'triangle'
              ? new Triangle({ ...common, width: 170, height: 150 })
              : kind === 'line'
                ? new Line([0, 0, 200, 0], { stroke: color, strokeWidth: strokeWidth + 1 })
                : new Rect({ ...common, width: 200, height: 140 });
        canvas.add(shape);
        persistRef.current(shape as FolioObject);
        canvas.setActiveObject(shape);
        canvas.requestRenderAll();
        onSelection(selectionOf(shape as FolioObject));
      },
      addSticker(emoji: string) {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const sticker = new FabricText(emoji, {
          left: pageWidth * 0.35,
          top: pageHeight * 0.35,
          fontSize: 64,
          fontFamily: 'Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif',
        });
        canvas.add(sticker);
        persistRef.current(sticker as FolioObject);
        canvas.setActiveObject(sticker);
        canvas.requestRenderAll();
        onSelection(selectionOf(sticker as FolioObject));
      },
      deleteSelected() {
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.getActiveObjects().forEach((object) => canvas.remove(object));
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        onSelection(null);
      },
      bringForward() {
        const canvas = canvasRef.current;
        const active = canvas?.getActiveObject();
        if (canvas && active) {
          canvas.bringObjectForward(active);
          active.setCoords();
          canvas.requestRenderAll();
        }
      },
      sendBackward() {
        const canvas = canvasRef.current;
        const active = canvas?.getActiveObject();
        if (canvas && active) {
          canvas.sendObjectBackwards(active);
          active.setCoords();
          canvas.requestRenderAll();
        }
      },
      setSelectedOpacity(value: number) {
        const canvas = canvasRef.current;
        const active = canvas?.getActiveObject() as FolioObject | null;
        if (!canvas || !active) return;
        active.set({ opacity: value });
        canvas.requestRenderAll();
        canvas.fire('object:modified', { target: active });
      },
      clearSelection() {
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        onSelection(null);
      },
      getSelection() {
        return selectionOf((canvasRef.current?.getActiveObject() as FolioObject | null) ?? null);
      },
    }),
    [color, strokeWidth, pageWidth, pageHeight, onSelection],
  );

  return (
    <div
      ref={containerRef}
      className="absolute inset-0"
      style={{ pointerEvents: !editable || tool === 'text' ? 'none' : 'auto' }}
    />
  );
});
