import { useEffect, useRef, useState } from 'preact/hooks';
import {
  parseHtmlDocument,
  reassembleHtmlDocument,
  type HtmlDocumentParts,
} from '../lib/htmlDocument';
import type { EditorPreferences } from '../lib/types';
import type { EditorController } from './controller';
import type { ContentOrigin } from './SourceEditor';
import type { HtmlCommand } from './htmlAdapter';
import { createContentEditableAdapter } from './contentEditableAdapter';
import FormatBar from '../components/FormatBar';
import { plainTextToHtml } from '../lib/pasteText';

interface Props {
  docId: string;
  value: string;
  origin: ContentOrigin;
  preferences: EditorPreferences;
  onChange: (html: string) => void;
  controller: { current: EditorController | null };
}

export default function HtmlWysiwyg({
  docId,
  value,
  origin,
  preferences,
  onChange,
  controller,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const adapter = useRef(createContentEditableAdapter());
  const partsRef = useRef<HtmlDocumentParts>(parseHtmlDocument(value));
  const onChangeRef = useRef(onChange);
  const [isFullDocument, setIsFullDocument] = useState(partsRef.current.isFullDocument);
  const [, forceRender] = useState(0);

  onChangeRef.current = onChange;

  useEffect(() => {
    if (!host.current) return;
    const engine = createContentEditableAdapter();
    adapter.current = engine;
    const parts = parseHtmlDocument(value);
    partsRef.current = parts;
    setIsFullDocument(parts.isFullDocument);

    engine.mount(host.current, parts.bodyHtml, (bodyHtml) => {
      onChangeRef.current(reassembleHtmlDocument(partsRef.current, bodyHtml));
    });

    controller.current = {
      setValue: (next) => {
        const nextParts = parseHtmlDocument(next);
        partsRef.current = nextParts;
        setIsFullDocument(nextParts.isFullDocument);
        engine.setHtml(nextParts.bodyHtml);
      },
      getValue: () => reassembleHtmlDocument(partsRef.current, engine.getHtml()),
      focus: () => engine.focus(),
      goToLine: () => engine.focus(),
      openSearch: () => engine.focus(),
      goToHeading: (index) => {
        const headings = host.current?.querySelectorAll('h1, h2, h3, h4, h5, h6');
        headings?.[index]?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      },
      insertMedia: (embed) => {
        const html =
          embed.kind === 'image'
            ? `<img src="${embed.src}" alt="${embed.alt.replace(/"/g, '&quot;')}">`
            : `<${embed.kind} controls src="${embed.src}"></${embed.kind}>`;
        engine.insertHtml(html);
      },
      insertHtml: (html) => engine.insertHtml(html),
      insertText: (text) => engine.insertHtml(plainTextToHtml(text)),
      runCommand: (command, commandValue) => engine.exec(command as HtmlCommand, commandValue),
      queryState: (command) => engine.isActive(command as HtmlCommand),
    };

    const refresh = () => forceRender((count) => count + 1);
    document.addEventListener('selectionchange', refresh);

    return () => {
      document.removeEventListener('selectionchange', refresh);
      controller.current = null;
      engine.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docId]);

  useEffect(() => {
    if (origin === 'rich') return;
    const timer = setTimeout(() => {
      const parts = parseHtmlDocument(value);
      partsRef.current = parts;
      setIsFullDocument(parts.isFullDocument);
      const focused = host.current && document.activeElement === host.current;
      if (!focused && adapter.current.getHtml() !== parts.bodyHtml) {
        adapter.current.setHtml(parts.bodyHtml);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [value, origin]);

  const runCommand = (command: string, commandValue?: string) => {
    adapter.current.exec(command as HtmlCommand, commandValue);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <FormatBar
        html
        isActive={(command, commandValue) =>
          adapter.current.isActive((commandValue ?? command) as HtmlCommand)
        }
        onCommand={runCommand}
      />
      {isFullDocument ? (
        <div class="html-note">
          Editing <code>&lt;body&gt;</code> of a full HTML document. Head, styles, and title are
          preserved.
        </div>
      ) : null}
      <div class="html-editor">
        <div
          ref={host}
          class="html-editor__canvas"
          style={{ fontSize: `${preferences.fontSize}px` }}
          aria-label="HTML visual editor"
        />
      </div>
    </div>
  );
}
