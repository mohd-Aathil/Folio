import { useEffect, useReducer, useState, type RefObject } from 'react';
import type { Editor } from '@tiptap/react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Copy,
  Italic,
  Link2,
  List,
  ListOrdered,
  Strikethrough,
  Trash2,
  Underline as UnderlineIcon,
} from 'lucide-react';
import {
  HANDWRITING_FONTS,
  HIGHLIGHTER_COLORS,
  INK_COLORS,
  PAGE_BACKGROUNDS,
  STICKERS,
  type ThemeDesign,
} from '../../data/design';
import { cn } from '../../utils/cn';
import type { DrawingLayerHandle, EditorTool, SelectionInfo } from './types';
import type { Page, PageBackground } from '../../types/models';

interface ContextPanelProps {
  page: Page | null;
  theme: ThemeDesign;
  editor: Editor | null;
  tool: EditorTool;
  canEdit: boolean;
  isOwner: boolean;
  selection: SelectionInfo | null;
  color: string;
  onColor: (value: string) => void;
  strokeWidth: number;
  onStrokeWidth: (value: number) => void;
  highlighterColor: string;
  onHighlighterColor: (value: string) => void;
  highlighterWidth: number;
  onHighlighterWidth: (value: number) => void;
  fontFamily: string;
  defaultFont: string;
  onDefaultFont: (value: string) => void;
  drawingRef: RefObject<DrawingLayerHandle | null>;
  onPageTitle: (title: string) => void;
  onPageBackground: (background: PageBackground) => void;
  onDuplicatePage: () => void;
  onDeletePage: () => void;
  onSticker: (emoji: string) => void;
  onPickImage: () => void;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-sand/70 px-4 py-4 last:border-b-0">
      <h3 className="mb-3 text-[10px] font-medium uppercase tracking-[0.18em] text-muted">{title}</h3>
      {children}
    </section>
  );
}

function IconToggle({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        'flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors',
        active ? 'bg-brown text-cream' : 'text-muted hover:bg-beige hover:text-charcoal',
      )}
    >
      {children}
    </button>
  );
}

function Swatch({ value, active, onClick }: { value: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={`Use colour ${value}`}
      className={cn(
        'h-6 w-6 rounded-full border transition-transform',
        active ? 'scale-110 border-charcoal' : 'border-black/10 hover:scale-105',
      )}
      style={{ background: value }}
    />
  );
}

export function ContextPanel(props: ContextPanelProps) {
  const {
    page,
    theme,
    editor,
    tool,
    canEdit,
    isOwner,
    selection,
    color,
    onColor,
    strokeWidth,
    onStrokeWidth,
    highlighterColor,
    onHighlighterColor,
    highlighterWidth,
    onHighlighterWidth,
    fontFamily,
    defaultFont,
    onDefaultFont,
    drawingRef,
    onPageTitle,
    onPageBackground,
    onDuplicatePage,
    onDeletePage,
    onSticker,
    onPickImage,
  } = props;

  const [, bump] = useReducer((n: number) => n + 1, 0);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkValue, setLinkValue] = useState('');

  useEffect(() => {
    if (!editor) return;
    const handler = () => bump();
    editor.on('transaction', handler);
    editor.on('selectionUpdate', handler);
    return () => {
      editor.off('transaction', handler);
      editor.off('selectionUpdate', handler);
    };
  }, [editor]);

  const headingValue = editor?.isActive('heading', { level: 1 })
    ? '1'
    : editor?.isActive('heading', { level: 2 })
      ? '2'
      : editor?.isActive('heading', { level: 3 })
        ? '3'
        : '0';

  const applyLink = () => {
    if (!editor) return;
    if (!linkValue.trim()) editor.chain().focus().unsetLink().run();
    else editor.chain().focus().extendMarkRange('link').setLink({ href: linkValue.trim() }).run();
    setLinkOpen(false);
    setLinkValue('');
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto folio-scroll bg-cream">
      {canEdit && tool === 'text' && editor ? (
        <Section title="Text">
          <div className="flex flex-wrap items-center gap-1">
            <IconToggle label="Bold" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
              <Bold size={14} />
            </IconToggle>
            <IconToggle
              label="Italic"
              active={editor.isActive('italic')}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            >
              <Italic size={14} />
            </IconToggle>
            <IconToggle
              label="Underline"
              active={editor.isActive('underline')}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
            >
              <UnderlineIcon size={14} />
            </IconToggle>
            <IconToggle
              label="Strikethrough"
              active={editor.isActive('strike')}
              onClick={() => editor.chain().focus().toggleStrike().run()}
            >
              <Strikethrough size={14} />
            </IconToggle>
            <span className="mx-1 h-5 w-px bg-sand" />
            <IconToggle
              label="Bullet list"
              active={editor.isActive('bulletList')}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
            >
              <List size={14} />
            </IconToggle>
            <IconToggle
              label="Numbered list"
              active={editor.isActive('orderedList')}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
            >
              <ListOrdered size={14} />
            </IconToggle>
            <span className="mx-1 h-5 w-px bg-sand" />
            <IconToggle
              label="Align left"
              active={editor.isActive({ textAlign: 'left' })}
              onClick={() => editor.chain().focus().setTextAlign('left').run()}
            >
              <AlignLeft size={14} />
            </IconToggle>
            <IconToggle
              label="Align centre"
              active={editor.isActive({ textAlign: 'center' })}
              onClick={() => editor.chain().focus().setTextAlign('center').run()}
            >
              <AlignCenter size={14} />
            </IconToggle>
            <IconToggle
              label="Align right"
              active={editor.isActive({ textAlign: 'right' })}
              onClick={() => editor.chain().focus().setTextAlign('right').run()}
            >
              <AlignRight size={14} />
            </IconToggle>
            <IconToggle label="Link" active={editor.isActive('link')} onClick={() => setLinkOpen((v) => !v)}>
              <Link2 size={14} />
            </IconToggle>
          </div>

          {linkOpen ? (
            <div className="mt-2 flex gap-1">
              <input
                value={linkValue}
                onChange={(e) => setLinkValue(e.target.value)}
                placeholder="https://"
                className="h-8 flex-1 rounded-[6px] border border-sand bg-ivory px-2 text-xs focus:outline-none"
                onKeyDown={(e) => e.key === 'Enter' && applyLink()}
              />
              <button
                onClick={applyLink}
                className="rounded-[6px] bg-brown px-2 text-xs text-cream hover:bg-[#6f573f]"
              >
                Set
              </button>
            </div>
          ) : null}

          <div className="mt-3 grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block text-[10px] uppercase tracking-wider text-muted">Style</span>
              <select
                value={headingValue}
                onChange={(event) => {
                  const value = event.target.value;
                  if (value === '0') editor.chain().focus().setParagraph().run();
                  else
                    editor
                      .chain()
                      .focus()
                      .toggleHeading({ level: Number(value) as 1 | 2 | 3 })
                      .run();
                }}
                className="h-8 w-full rounded-[6px] border border-sand bg-ivory px-1.5 text-xs text-charcoal focus:outline-none"
              >
                <option value="0">Body</option>
                <option value="1">Heading 1</option>
                <option value="2">Heading 2</option>
                <option value="3">Heading 3</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[10px] uppercase tracking-wider text-muted">Size</span>
              <select
                defaultValue=""
                onChange={(event) => {
                  if (event.target.value) editor.chain().focus().setFontSize(event.target.value).run();
                  else editor.chain().focus().unsetFontSize().run();
                }}
                className="h-8 w-full rounded-[6px] border border-sand bg-ivory px-1.5 text-xs text-charcoal focus:outline-none"
              >
                <option value="">Default</option>
                {['16px', '18px', '20px', '24px', '28px', '32px', '40px'].map((size) => (
                  <option key={size} value={size}>
                    {size.replace('px', '')}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="mt-2 block">
            <span className="mb-1 block text-[10px] uppercase tracking-wider text-muted">Handwriting</span>
            <select
              value={editor.getAttributes('textStyle').fontFamily ?? ''}
              onChange={(event) => {
                const value = event.target.value;
                if (value) editor.chain().focus().setFontFamily(value).run();
                else editor.chain().focus().unsetFontFamily().run();
              }}
              className="h-8 w-full rounded-[6px] border border-sand bg-ivory px-1.5 text-xs text-charcoal focus:outline-none"
            >
              <option value="">Page font</option>
              {HANDWRITING_FONTS.map((font) => (
                <option key={font.id} value={font.family}>
                  {font.label}
                </option>
              ))}
            </select>
          </label>

          <label className="mt-2 block">
            <span className="mb-1 block text-[10px] uppercase tracking-wider text-muted">Line spacing</span>
            <select
              defaultValue=""
              onChange={(event) => {
                if (event.target.value) editor.chain().focus().setLineHeight(event.target.value).run();
                else editor.chain().focus().unsetLineHeight().run();
              }}
              className="h-8 w-full rounded-[6px] border border-sand bg-ivory px-1.5 text-xs text-charcoal focus:outline-none"
            >
              <option value="">Default</option>
              {['1.2', '1.5', '1.72', '2'].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>

          <div className="mt-3">
            <span className="mb-1.5 block text-[10px] uppercase tracking-wider text-muted">Ink</span>
            <div className="flex flex-wrap gap-1.5">
              {INK_COLORS.map((value) => (
                <Swatch
                  key={value}
                  value={value}
                  active={editor.getAttributes('textStyle').color === value}
                  onClick={() => editor.chain().focus().setColor(value).run()}
                />
              ))}
            </div>
          </div>

          <div className="mt-3">
            <span className="mb-1.5 block text-[10px] uppercase tracking-wider text-muted">Highlight</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {HIGHLIGHTER_COLORS.map((value) => (
                <Swatch
                  key={value}
                  value={value}
                  active={editor.isActive('highlight', { color: value })}
                  onClick={() => editor.chain().focus().toggleHighlight({ color: value }).run()}
                />
              ))}
              <button
                onClick={() => editor.chain().focus().unsetHighlight().run()}
                className="rounded-[6px] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-muted hover:text-charcoal"
              >
                None
              </button>
            </div>
          </div>
        </Section>
      ) : null}

      {canEdit && (tool === 'pen' || tool === 'pencil' || tool === 'highlighter' || tool === 'eraser') ? (
        <Section title="Ink">
          {tool === 'highlighter' ? (
            <>
              <div className="flex flex-wrap gap-1.5">
                {HIGHLIGHTER_COLORS.map((value) => (
                  <Swatch
                    key={value}
                    value={value}
                    active={highlighterColor === value}
                    onClick={() => onHighlighterColor(value)}
                  />
                ))}
              </div>
              <label className="mt-3 block">
                <span className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-wider text-muted">
                  Width <span>{highlighterWidth}px</span>
                </span>
                <input
                  type="range"
                  min={10}
                  max={48}
                  value={highlighterWidth}
                  onChange={(e) => onHighlighterWidth(Number(e.target.value))}
                  className="w-full accent-[#80664F]"
                />
              </label>
            </>
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5">
                {INK_COLORS.map((value) => (
                  <Swatch key={value} value={value} active={color === value} onClick={() => onColor(value)} />
                ))}
              </div>
              <label className="mt-3 block">
                <span className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-wider text-muted">
                  Width <span>{strokeWidth}px</span>
                </span>
                <input
                  type="range"
                  min={1}
                  max={20}
                  value={strokeWidth}
                  onChange={(e) => onStrokeWidth(Number(e.target.value))}
                  className="w-full accent-[#80664F]"
                />
              </label>
            </>
          )}
          <p className="mt-3 font-hand text-[17px] leading-snug text-muted">
            {tool === 'eraser' ? 'Touch an ink mark to lift it away.' : 'Draw with a mouse, a finger or a stylus.'}
          </p>
        </Section>
      ) : null}

      {canEdit && tool === 'sticker' ? (
        <Section title="Stickers">
          <div className="grid grid-cols-5 gap-1">
            {STICKERS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => onSticker(emoji)}
                className="flex h-9 items-center justify-center rounded-[6px] text-xl transition-colors hover:bg-beige"
                aria-label={`Add sticker ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </Section>
      ) : null}

      {canEdit && tool === 'image' ? (
        <Section title="Photograph">
          <button
            onClick={onPickImage}
            className="w-full rounded-folio border border-dashed border-sand bg-ivory/70 px-3 py-6 text-sm text-muted hover:border-brown/50 hover:text-charcoal"
          >
            Choose a photo to place on this page
          </button>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            Photos are resized before upload. Drag the corners to scale, and the top handle to rotate.
          </p>
        </Section>
      ) : null}

      {canEdit && (tool === 'select' || tool === 'sticker' || tool === 'image') ? (
        <Section title="Selected object">
          {selection ? (
            <>
              <p className="text-xs text-muted">
                {selection.type} · {selection.width} × {selection.height}
                {selection.angle ? ` · ${selection.angle}°` : ''}
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                <IconToggle label="Bring forward" active={false} onClick={() => drawingRef.current?.bringForward()}>
                  <ArrowUp size={14} />
                </IconToggle>
                <IconToggle label="Send backward" active={false} onClick={() => drawingRef.current?.sendBackward()}>
                  <ArrowDown size={14} />
                </IconToggle>
                <IconToggle label="Delete object" active={false} onClick={() => drawingRef.current?.deleteSelected()}>
                  <Trash2 size={14} />
                </IconToggle>
              </div>
              <label className="mt-3 block">
                <span className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-wider text-muted">
                  Opacity <span>{selection.opacity}%</span>
                </span>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={selection.opacity}
                  onChange={(e) => drawingRef.current?.setSelectedOpacity(Number(e.target.value) / 100)}
                  className="w-full accent-[#80664F]"
                />
              </label>
            </>
          ) : (
            <p className="text-xs leading-relaxed text-muted">
              Click a drawing, photo or shape to move, resize or rotate it.
            </p>
          )}
        </Section>
      ) : null}

      {page ? (
        <Section title="This page">
          <input
            value={page.title}
            disabled={!canEdit}
            onChange={(e) => onPageTitle(e.target.value)}
            placeholder={`Page ${page.index + 1}`}
            className="h-8 w-full rounded-[6px] border border-sand bg-ivory px-2 text-xs text-charcoal focus:outline-none disabled:opacity-60"
          />
          <div className="mt-3 flex flex-wrap gap-1.5">
            {PAGE_BACKGROUNDS.map((bg) => (
              <button
                key={bg.id}
                disabled={!canEdit}
                onClick={() => onPageBackground(bg.id)}
                className={cn(
                  'rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider transition-colors',
                  page.background === bg.id
                    ? 'border-brown bg-brown text-cream'
                    : 'border-sand text-muted hover:text-charcoal',
                )}
              >
                {bg.label}
              </button>
            ))}
          </div>
          <div className="mt-3 flex gap-1">
            <button
              onClick={onDuplicatePage}
              disabled={!canEdit}
              className="inline-flex items-center gap-1 rounded-[6px] border border-sand px-2 py-1 text-[11px] text-muted hover:text-charcoal disabled:opacity-50"
            >
              <Copy size={12} /> Duplicate
            </button>
            <button
              onClick={onDeletePage}
              disabled={!canEdit}
              className="inline-flex items-center gap-1 rounded-[6px] border border-sand px-2 py-1 text-[11px] text-muted hover:text-[#8c352f] disabled:opacity-50"
            >
              <Trash2 size={12} /> Delete
            </button>
          </div>
        </Section>
      ) : null}

      <Section title="Notebook">
        <label className="block">
          <span className="mb-1 block text-[10px] uppercase tracking-wider text-muted">Default page font</span>
          <select
            value={defaultFont}
            disabled={!isOwner}
            onChange={(e) => onDefaultFont(e.target.value)}
            className="h-8 w-full rounded-[6px] border border-sand bg-ivory px-1.5 text-xs text-charcoal focus:outline-none disabled:opacity-60"
          >
            {HANDWRITING_FONTS.map((font) => (
              <option key={font.id} value={font.family}>
                {font.label}
              </option>
            ))}
          </select>
        </label>
        <p className="mt-2 text-[11px] text-muted">Paper theme: {theme.name}</p>
        <p className="mt-1 text-[11px] text-muted">Page font: {fontFamily}</p>
      </Section>
    </div>
  );
}
