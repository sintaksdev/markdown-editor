import { useEffect, useRef, useState } from 'preact/hooks';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { TableKit } from '@tiptap/extension-table';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import { Markdown } from 'tiptap-markdown';
import { MarkdownImage, MediaBlock } from './extensions/mediaNodes';
import {
  MathBlock,
  MathInline,
  MermaidBlock,
  type EditMathTarget,
  type EditMermaidTarget,
} from './extensions/richBlockNodes';
import { imageFileToEmbed, pickMediaFile, type MediaEmbed } from '../lib/media';
import type { EditorPreferences } from '../lib/types';
import type { EditorController } from './controller';
import type { ContentOrigin } from './SourceEditor';
import FormatBar from '../components/FormatBar';
import MathModal from '../components/MathModal';
import MermaidModal from '../components/MermaidModal';
import { plainTextToHtml } from '../lib/pasteText';

interface Props {
  docId: string;
  value: string;
  origin: ContentOrigin;
  preferences: EditorPreferences;
  onChange: (markdown: string) => void;
  controller: { current: EditorController | null };
  onNotify?: (message: string, tone?: 'info' | 'error') => void;
}

const getMarkdown = (editor: Editor): string =>
  (editor.storage as { markdown?: { getMarkdown?: () => string } }).markdown?.getMarkdown?.() ??
  editor.getHTML();

// Serializers may add or drop a trailing newline; comparing normalized values
// keeps external updates idempotent so they cannot feed back into a loop.
const sameMarkdown = (a: string, b: string): boolean =>
  a.replace(/\s+$/, '') === b.replace(/\s+$/, '');

const LINK_PROMPT = 'Link URL (leave empty to remove)';

export default function MarkdownWysiwyg({
  docId,
  value,
  origin,
  preferences,
  onChange,
  controller,
  onNotify,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const editorRef = useRef<Editor | null>(null);
  const onChangeRef = useRef(onChange);
  const onNotifyRef = useRef(onNotify);
  const applyingExternal = useRef(false);
  // Mutations started from our own UI (toolbar, context menu, dialogs) must be
  // emitted even though the button or dialog holds focus at that moment. The
  // editor is only "focused" for changes the user typed directly.
  const localMutation = useRef(0);
  const applyLocal = (build: () => void) => {
    localMutation.current += 1;
    try {
      build();
    } finally {
      localMutation.current -= 1;
    }
  };
  const [, forceRender] = useState(0);
  const [mathModal, setMathModal] = useState<EditMathTarget | null>(null);
  const [mermaidModal, setMermaidModal] = useState<EditMermaidTarget | null>(null);
  const runCommandRef = useRef<(command: string, commandValue?: string) => void>(() => {});

  onChangeRef.current = onChange;
  onNotifyRef.current = onNotify;

  useEffect(() => {
    if (!host.current) return;

    const editor = new Editor({
      element: host.current,
      content: value,
      extensions: [
        StarterKit.configure({
          heading: { levels: [1, 2, 3, 4] },
          link: {
            openOnClick: false,
            autolink: true,
            HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
          },
        }),
        TableKit.configure({ table: { resizable: false } }),
        TaskList,
        TaskItem.configure({ nested: true }),
        MarkdownImage,
        MediaBlock,
        MermaidBlock.configure({
          onEdit: (target) => setMermaidModal(target),
        }),
        MathBlock.configure({
          onEdit: (target) => setMathModal(target),
        }),
        MathInline.configure({
          onEdit: (target) => setMathModal(target),
        }),
        Markdown.configure({
          html: true,
          tightLists: true,
          linkify: true,
          breaks: false,
          transformPastedText: true,
          transformCopiedText: true,
          bulletListMarker: '-',
        }),
      ],
      editorProps: {
        attributes: {
          class: 'markdown-wysiwyg',
          spellcheck: 'true',
          'aria-label': 'Markdown rich text editor',
        },
      },
      onUpdate: ({ editor: instance }) => {
        if (applyingExternal.current) return;
        if (!instance.isFocused && localMutation.current === 0) return;
        forceRender((count) => count + 1);
        onChangeRef.current(getMarkdown(instance));
      },
      onSelectionUpdate: () => forceRender((count) => count + 1),
    });

    editorRef.current = editor;

    controller.current = {
      setValue: (next) => {
        if (sameMarkdown(getMarkdown(editor), next)) return;
        applyingExternal.current = true;
        editor.commands.setContent(next, { emitUpdate: false });
        applyingExternal.current = false;
      },
      getValue: () => getMarkdown(editor),
      focus: () => editor.commands.focus(),
      goToLine: () => editor.commands.focus('start'),
      openSearch: () => editor.commands.focus(),
      goToHeading: (index) => {
        const headings = host.current?.querySelectorAll('h1, h2, h3, h4, h5, h6');
        const target = headings?.[index];
        target?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      },
      insertMedia: (embed: MediaEmbed) => {
        applyLocal(() => {
          if (embed.kind === 'image') {
            editor.chain().focus().setImage({ src: embed.src, alt: embed.alt }).run();
            return;
          }
          editor
            .chain()
            .focus()
            .insertContent({ type: 'mediaBlock', attrs: { kind: embed.kind, src: embed.src } })
            .run();
        });
      },
      insertHtml: (html) => {
        applyLocal(() => {
          editor.chain().focus().insertContent(html).run();
        });
      },
      insertText: (text) => {
        applyLocal(() => {
          editor.chain().focus().insertContent(plainTextToHtml(text)).run();
        });
      },
      runCommand: (command, commandValue) => {
        runCommandRef.current(command, commandValue);
      },
      queryState: (command, commandValue) => {
        if (command === 'heading') {
          return Number(commandValue?.replace('h', '')) === editor.getAttributes('heading').level;
        }
        return editor.isActive(command);
      },
    };

    return () => {
      controller.current = null;
      editor.destroy();
      editorRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docId]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    if (origin === 'rich') return;
    const timer = setTimeout(() => {
      if (sameMarkdown(getMarkdown(editor), value)) return;
      applyingExternal.current = true;
      editor.commands.setContent(value, { emitUpdate: false });
      applyingExternal.current = false;
    }, 150);
    return () => clearTimeout(timer);
  }, [value, origin]);

  const insertMediaFile = async () => {
    const file = await pickMediaFile();
    if (!file) return;
    const result = await imageFileToEmbed(file);
    if ('error' in result) {
      onNotifyRef.current?.(result.error, 'error');
      return;
    }
    const editor = editorRef.current;
    if (!editor) return;
    applyLocal(() => {
      if (result.embed.kind === 'image') {
        editor.chain().focus().setImage({ src: result.embed.src, alt: result.embed.alt }).run();
      } else {
        editor
          .chain()
          .focus()
          .insertContent({
            type: 'mediaBlock',
            attrs: { kind: result.embed.kind, src: result.embed.src },
          })
          .run();
      }
    });
  };

  const runCommand = (command: string, commandValue?: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    const chain = editor.chain().focus();

    applyLocal(() => {
      switch (command) {
        case 'h1':
        case 'h2':
        case 'h3':
          chain.toggleHeading({ level: Number(command.slice(1)) as 1 | 2 | 3 }).run();
          break;
        case 'bold':
          chain.toggleBold().run();
          break;
        case 'italic':
          chain.toggleItalic().run();
          break;
        case 'underline':
          chain.toggleUnderline().run();
          break;
        case 'strike':
          chain.toggleStrike().run();
          break;
        case 'code':
          chain.toggleCode().run();
          break;
        case 'codeblock':
          chain.toggleCodeBlock().run();
          break;
        case 'bullet':
          chain.toggleBulletList().run();
          break;
        case 'ordered':
          chain.toggleOrderedList().run();
          break;
        case 'task':
          chain.toggleTaskList().run();
          break;
        case 'quote':
          chain.toggleBlockquote().run();
          break;
        case 'rule':
          chain.setHorizontalRule().run();
          break;
        case 'table':
          chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
          break;
        case 'image':
          void insertMediaFile();
          break;
        case 'math':
          setMathModal({ latex: 'E = mc^2', display: true, pos: null });
          break;
        case 'diagram':
          setMermaidModal({
            code: 'flowchart LR\n    A[Start] --> B[End]',
            pos: null,
          });
          break;
        case 'link': {
          const previous = editor.getAttributes('link').href as string | undefined;
          const url = window.prompt(LINK_PROMPT, previous ?? 'https://');
          if (url === null) return;
          if (!url.trim()) {
            chain.extendMarkRange('link').unsetLink().run();
            return;
          }
          chain.extendMarkRange('link').setLink({ href: url.trim() }).run();
          break;
        }
        case 'undo':
          chain.undo().run();
          break;
        case 'redo':
          chain.redo().run();
          break;
        case 'removeFormat':
          chain.unsetAllMarks().clearNodes().run();
          break;
        default:
          break;
      }
    });
    void commandValue;
  };

  runCommandRef.current = runCommand;

  const NODE_FOR_COMMAND: Record<string, string> = {
    bullet: 'bulletList',
    ordered: 'orderedList',
    task: 'taskList',
    quote: 'blockquote',
    codeblock: 'codeBlock',
    rule: 'horizontalRule',
    table: 'table',
  };

  const isActive = (command: string, commandValue?: string) => {
    const editor = editorRef.current;
    if (!editor) return false;
    if (command === 'heading') {
      const level = Number((commandValue ?? '').replace('h', '')) || 0;
      return editor.isActive('heading', { level });
    }
    return editor.isActive(NODE_FOR_COMMAND[command] ?? command);
  };

  const saveMath = (latex: string, display: boolean) => {
    const editor = editorRef.current;
    if (!editor) return;
    const targetPos = mathModal?.pos ?? null;
    const nextNode = display
      ? { type: 'mathBlock', attrs: { latex } }
      : { type: 'mathInline', attrs: { latex } };

    if (typeof targetPos === 'number') {
      const existing = editor.state.doc.nodeAt(targetPos);
      if (existing) {
        applyLocal(() => {
          editor
            .chain()
            .focus()
            .deleteRange({ from: targetPos, to: targetPos + existing.nodeSize })
            .insertContentAt(targetPos, nextNode)
            .run();
        });
        return;
      }
    }
    applyLocal(() => {
      editor.chain().focus().insertContent(nextNode).run();
    });
  };

  const deleteMath = () => {
    const editor = editorRef.current;
    const targetPos = mathModal?.pos ?? null;
    if (!editor || typeof targetPos !== 'number') return;
    const existing = editor.state.doc.nodeAt(targetPos);
    if (!existing) return;
    applyLocal(() => {
      editor
        .chain()
        .focus()
        .deleteRange({ from: targetPos, to: targetPos + existing.nodeSize })
        .run();
    });
  };

  const saveMermaid = (code: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    const targetPos = mermaidModal?.pos ?? null;
    const nextNode = { type: 'mermaidBlock', attrs: { code } };

    if (typeof targetPos === 'number') {
      const existing = editor.state.doc.nodeAt(targetPos);
      if (existing) {
        applyLocal(() => {
          editor
            .chain()
            .focus()
            .deleteRange({ from: targetPos, to: targetPos + existing.nodeSize })
            .insertContentAt(targetPos, nextNode)
            .run();
        });
        return;
      }
    }
    applyLocal(() => {
      editor.chain().focus().insertContent(nextNode).run();
    });
  };

  const deleteMermaid = () => {
    const editor = editorRef.current;
    const targetPos = mermaidModal?.pos ?? null;
    if (!editor || typeof targetPos !== 'number') return;
    const existing = editor.state.doc.nodeAt(targetPos);
    if (!existing) return;
    applyLocal(() => {
      editor
        .chain()
        .focus()
        .deleteRange({ from: targetPos, to: targetPos + existing.nodeSize })
        .run();
    });
  };

  return (
    <div class="wysiwyg-wrap" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <FormatBar isActive={isActive} onCommand={runCommand} />
      <div class="wysiwyg" ref={host} style={{ fontSize: `${preferences.fontSize}px` }} />
      {mathModal ? (
        <MathModal
          initialLatex={mathModal.latex}
          initialDisplay={mathModal.display}
          editing={typeof mathModal.pos === 'number'}
          onSave={saveMath}
          onDelete={typeof mathModal.pos === 'number' ? deleteMath : undefined}
          onClose={() => setMathModal(null)}
        />
      ) : null}
      {mermaidModal ? (
        <MermaidModal
          initialCode={mermaidModal.code}
          editing={typeof mermaidModal.pos === 'number'}
          onSave={saveMermaid}
          onDelete={typeof mermaidModal.pos === 'number' ? deleteMermaid : undefined}
          onClose={() => setMermaidModal(null)}
        />
      ) : null}
    </div>
  );
}
