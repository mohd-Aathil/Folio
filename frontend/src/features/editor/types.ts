export type EditorTool =
  | 'select'
  | 'text'
  | 'pen'
  | 'pencil'
  | 'highlighter'
  | 'eraser'
  | 'sticker'
  | 'image';

export interface SelectionInfo {
  id: string;
  type: string;
  width: number;
  height: number;
  angle: number;
  opacity: number;
  isImage: boolean;
}

export interface DrawingLayerHandle {
  addImage(src: string): Promise<void>;
  addShape(kind: 'rect' | 'ellipse' | 'triangle' | 'line'): void;
  addSticker(emoji: string): void;
  deleteSelected(): void;
  bringForward(): void;
  sendBackward(): void;
  setSelectedOpacity(value: number): void;
  clearSelection(): void;
  getSelection(): SelectionInfo | null;
}

export interface PageSize {
  width: number;
  height: number;
}

export const PAGE_WIDTH = 820;
export const PAGE_HEIGHT = 1060;
