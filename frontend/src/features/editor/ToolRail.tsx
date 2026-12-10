import {
  Eraser,
  Highlighter,
  ImagePlus,
  MousePointer2,
  Pencil,
  PenLine,
  Redo2,
  Shapes,
  Sticker,
  Type,
  Undo2,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import type { EditorTool } from './types';

interface ToolRailProps {
  tool: EditorTool;
  canEdit: boolean;
  onSelectTool: (tool: EditorTool) => void;
  onPickImage: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onShape: () => void;
}

function RailButton({
  active,
  label,
  onClick,
  children,
  disabled,
}: {
  active?: boolean;
  label: string;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        'group relative flex h-10 w-10 items-center justify-center rounded-[9px] transition-colors',
        active ? 'bg-brown text-cream shadow-soft' : 'text-muted hover:bg-beige hover:text-charcoal',
        disabled && 'cursor-not-allowed opacity-40 hover:bg-transparent',
      )}
    >
      {children}
    </button>
  );
}

export function ToolRail({
  tool,
  canEdit,
  onSelectTool,
  onPickImage,
  onUndo,
  onRedo,
  onShape,
}: ToolRailProps) {
  return (
    <div className="pointer-events-auto flex flex-row items-center gap-1 rounded-2xl border border-sand bg-cream/95 p-1.5 shadow-soft backdrop-blur md:flex-col md:rounded-[14px] md:p-2">
      <RailButton label="Select objects" active={tool === 'select'} onClick={() => onSelectTool('select')}>
        <MousePointer2 size={17} />
      </RailButton>
      <RailButton
        label="Write text"
        active={tool === 'text'}
        onClick={() => onSelectTool('text')}
        disabled={!canEdit}
      >
        <Type size={17} />
      </RailButton>

      <span className="mx-1 h-6 w-px bg-sand md:mx-0 md:my-1 md:h-px md:w-6" />

      <RailButton label="Pen" active={tool === 'pen'} onClick={() => onSelectTool('pen')} disabled={!canEdit}>
        <PenLine size={17} />
      </RailButton>
      <RailButton
        label="Pencil"
        active={tool === 'pencil'}
        onClick={() => onSelectTool('pencil')}
        disabled={!canEdit}
      >
        <Pencil size={17} />
      </RailButton>
      <RailButton
        label="Highlighter"
        active={tool === 'highlighter'}
        onClick={() => onSelectTool('highlighter')}
        disabled={!canEdit}
      >
        <Highlighter size={17} />
      </RailButton>
      <RailButton
        label="Eraser"
        active={tool === 'eraser'}
        onClick={() => onSelectTool('eraser')}
        disabled={!canEdit}
      >
        <Eraser size={17} />
      </RailButton>

      <span className="mx-1 h-6 w-px bg-sand md:mx-0 md:my-1 md:h-px md:w-6" />

      <RailButton label="Add photo" onClick={onPickImage} disabled={!canEdit}>
        <ImagePlus size={17} />
      </RailButton>
      <RailButton label="Add shape" onClick={onShape} disabled={!canEdit}>
        <Shapes size={17} />
      </RailButton>
      <RailButton
        label="Stickers"
        active={tool === 'sticker'}
        onClick={() => onSelectTool('sticker')}
        disabled={!canEdit}
      >
        <Sticker size={17} />
      </RailButton>

      <span className="mx-1 h-6 w-px bg-sand md:mx-0 md:my-1 md:h-px md:w-6" />

      <RailButton label="Undo" onClick={onUndo} disabled={!canEdit}>
        <Undo2 size={17} />
      </RailButton>
      <RailButton label="Redo" onClick={onRedo} disabled={!canEdit}>
        <Redo2 size={17} />
      </RailButton>
    </div>
  );
}
