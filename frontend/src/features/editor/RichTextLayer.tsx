import { useEffect, useMemo, useRef } from 'react';
import type { JSONContent } from '@tiptap/core';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import FontFamily from '@tiptap/extension-font-family';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import type { HocuspocusProvider } from '@hocuspocus/provider';
import type * as Y from 'yjs';
import { FontSize, LineHeight } from './extensions/textFormatting';
import { ensurePage } from '../collaboration/yjsModel';
import type { AppUser } from '../../types/models';
import { colorFromId } from '../../utils/ids';

interface RichTextLayerProps {
  doc: Y.Doc;
  pageId: string;
  editable: boolean;
  fontFamily: string;
  provider: HocuspocusProvider | null;
  user: AppUser | null;
  onEditorReady?: (editor: Editor | null) => void;
  onTextChange?: (text: string) => void;
  /** Content to place in a freshly duplicated page (applied once). */
  initialContent?: JSONContent | null;
}

export function RichTextLayer({
  doc,
  pageId,
  editable,
  fontFamily,
  provider,
  user,
  onEditorReady,
  onTextChange,
  initialContent,
}: RichTextLayerProps) {
  const fragment = useMemo(() => ensurePage(doc, pageId).text, [doc, pageId]);
  const appliedRef = useRef(false);

  const extensions = useMemo(() => {
    const list = [
      StarterKit.configure({ history: false }),
      Underline,
      TextStyle,
      FontSize,
      LineHeight,
      Color,
      FontFamily,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({ openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener noreferrer' } }),
      Placeholder.configure({ placeholder: 'Begin here…' }),
      Collaboration.configure({ fragment }),
    ];
    if (provider && user) {
      list.push(
        CollaborationCursor.configure({
          provider,
          user: { name: user.displayName, color: colorFromId(user.uid) },
        }) as never,
      );
    }
    return list;
  }, [fragment, provider, user]);

  const editor = useEditor(
    {
      extensions,
      editable,
      editorProps: {
        attributes: {
          class: 'folio-prose h-full',
          spellcheck: 'true',
          'aria-label': 'Page text',
        },
      },
      onUpdate: ({ editor: instance }) => {
        onTextChange?.(instance.getText());
      },
    },
    [extensions],
  );

  useEffect(() => {
    onEditorReady?.(editor);
    return () => onEditorReady?.(null);
  }, [editor, onEditorReady]);

  useEffect(() => {
    editor?.setEditable(editable);
    if (editable) editor?.commands.focus('end');
  }, [editor, editable]);

  useEffect(() => {
    if (!editor || !initialContent || appliedRef.current) return;
    if (!editor.isEmpty) return;
    appliedRef.current = true;
    editor.commands.insertContent(initialContent);
  }, [editor, initialContent]);

  return (
    <div className="h-full w-full" style={{ fontFamily: `'${fontFamily}', cursive` }}>
      <EditorContent editor={editor} className="h-full" />
    </div>
  );
}
