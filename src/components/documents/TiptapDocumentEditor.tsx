'use client';

import { useCallback, useMemo } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { Bold, Heading1, Heading2, Italic, List, ListOrdered, Redo2, Undo2 } from 'lucide-react';
import type { TiptapDocument } from '@/lib/types';

type EditorMode = 'plain-text' | 'tailored-cv';

function ToolbarButton({
  label,
  active = false,
  disabled = false,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral disabled:cursor-not-allowed disabled:opacity-45 ${active ? 'border-navy bg-[#edf2f8] text-navy' : 'border-transparent text-slate-600 hover:border-slate-200 hover:bg-slate-50'}`}
    >
      {children}
    </button>
  );
}

export function TiptapDocumentEditor({
  initialDocument,
  onChange,
  editable = true,
  mode = 'tailored-cv',
  placeholder = 'Start writing...',
}: {
  initialDocument: TiptapDocument;
  onChange?: (document: TiptapDocument) => void;
  editable?: boolean;
  mode?: EditorMode;
  placeholder?: string;
}) {
  const extensions = useMemo(() => [
    StarterKit.configure({
      blockquote: false,
      bold: mode === 'tailored-cv' ? {} : false,
      bulletList: mode === 'tailored-cv' ? {} : false,
      code: false,
      codeBlock: false,
      hardBreak: false,
      heading: mode === 'tailored-cv' ? { levels: [1, 2, 3, 4, 5, 6] } : false,
      horizontalRule: false,
      italic: mode === 'tailored-cv' ? {} : false,
      link: false,
      orderedList: mode === 'tailored-cv' ? {} : false,
      strike: false,
      underline: false,
    }),
    Placeholder.configure({ placeholder }),
  ], [mode, placeholder]);

  const handleUpdate = useCallback(({ editor }: { editor: { getJSON: () => unknown } }) => {
    onChange?.(editor.getJSON() as TiptapDocument);
  }, [onChange]);

  const editor = useEditor({
    extensions,
    content: initialDocument,
    editable,
    immediatelyRender: false,
    onUpdate: handleUpdate,
  });

  const editorState = useEditorState({
    editor,
    selector: ({ editor: currentEditor }) => currentEditor ? ({
      bold: currentEditor.isActive('bold'),
      italic: currentEditor.isActive('italic'),
      heading1: currentEditor.isActive('heading', { level: 1 }),
      heading2: currentEditor.isActive('heading', { level: 2 }),
      bulletList: currentEditor.isActive('bulletList'),
      orderedList: currentEditor.isActive('orderedList'),
      canUndo: currentEditor.can().undo(),
      canRedo: currentEditor.can().redo(),
    }) : null,
  });

  if (!editor) {
    return <div className="min-h-[420px] animate-pulse rounded-xl bg-slate-100" aria-label="Loading document editor" />;
  }

  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {editable && <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50/80 p-2" role="toolbar" aria-label="Document formatting">
        {mode === 'tailored-cv' && <>
          <ToolbarButton label="Bold" active={Boolean(editorState?.bold)} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="h-4 w-4" /></ToolbarButton>
          <ToolbarButton label="Italic" active={Boolean(editorState?.italic)} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="h-4 w-4" /></ToolbarButton>
          <span aria-hidden="true" className="mx-1 h-6 border-l border-slate-200" />
          <ToolbarButton label="Heading 1" active={Boolean(editorState?.heading1)} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}><Heading1 className="h-4 w-4" /></ToolbarButton>
          <ToolbarButton label="Heading 2" active={Boolean(editorState?.heading2)} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 className="h-4 w-4" /></ToolbarButton>
          <ToolbarButton label="Bulleted list" active={Boolean(editorState?.bulletList)} onClick={() => editor.chain().focus().toggleBulletList().run()}><List className="h-4 w-4" /></ToolbarButton>
          <ToolbarButton label="Numbered list" active={Boolean(editorState?.orderedList)} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered className="h-4 w-4" /></ToolbarButton>
          <span aria-hidden="true" className="mx-1 h-6 border-l border-slate-200" />
        </>}
        <ToolbarButton label="Undo" disabled={!editorState?.canUndo} onClick={() => editor.chain().focus().undo().run()}><Undo2 className="h-4 w-4" /></ToolbarButton>
        <ToolbarButton label="Redo" disabled={!editorState?.canRedo} onClick={() => editor.chain().focus().redo().run()}><Redo2 className="h-4 w-4" /></ToolbarButton>
        {mode === 'plain-text' && <span className="ml-2 text-xs text-slate-500">Cover letters are saved as plain text.</span>}
      </div>}
      <EditorContent
        editor={editor}
        aria-label={editable ? 'Document editor' : 'Document preview'}
        className={`tiptap-document min-h-[420px] overflow-x-auto px-5 py-6 text-sm leading-7 text-charcoal sm:px-8 sm:py-8 ${editable ? 'focus-within:outline-none' : ''}`}
      />
    </div>
  );
}

export function plainTextToTiptapDocument(text: string): TiptapDocument {
  return {
    type: 'doc',
    content: text.replace(/\r\n?/g, '\n').split('\n').map((line) => ({
      type: 'paragraph' as const,
      content: line ? [{ type: 'text' as const, text: line }] : [],
    })),
  };
}

export function normalizeTiptapDocument(document: TiptapDocument): TiptapDocument {
  const normalizeNode = (node: Record<string, unknown>): Record<string, unknown> => {
    const content = Array.isArray(node.content)
      ? node.content.map((child) => normalizeNode(child as Record<string, unknown>))
      : ['doc', 'paragraph', 'heading', 'bulletList', 'orderedList', 'listItem'].includes(String(node.type))
        ? []
        : undefined;
    return { ...node, ...(content ? { content } : {}) };
  };
  return normalizeNode(document as unknown as Record<string, unknown>) as unknown as TiptapDocument;
}
