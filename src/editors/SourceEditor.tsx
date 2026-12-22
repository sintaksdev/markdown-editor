import { useEffect, useRef } from 'preact/hooks';
import { EditorState, Compartment, type Extension } from '@codemirror/state';
import {
  EditorView,
  ViewPlugin,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
  dropCursor,
  rectangularSelection,
  crosshairCursor,
} from '@codemirror/view';
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
  undo,
  redo,
} from '@codemirror/commands';
import { markdown } from '@codemirror/lang-markdown';
import { html } from '@codemirror/lang-html';
import {
  bracketMatching,
  defaultHighlightStyle,
  HighlightStyle,
  indentOnInput,
  syntaxHighlighting,
} from '@codemirror/language';
import {
  highlightSelectionMatches,
  openSearchPanel,
  search,
  searchKeymap,
} from '@codemirror/search';
import type { DocType, EditorPreferences } from '../lib/types';
import type { EditorController } from './controller';

export type ContentOrigin = 'source' | 'rich' | 'external';

interface Props {
  docId: string;
  type: DocType;
  value: string;
  origin: ContentOrigin;
  preferences: EditorPreferences;
  onChange: (value: string) => void;
  controller: { current: EditorController | null };
}

// The scroller is a scrollable region; make it reachable by keyboard so
// assistive tech and axe can treat it as an interactive scroll container.
const scrollerFocusable = ViewPlugin.fromClass(
  class {
    constructor(view: EditorView) {
      view.scrollDOM.setAttribute('tabindex', '0');
      view.scrollDOM.setAttribute('aria-label', 'Editor scroll area');
    }
  },
);

const theme = EditorView.theme({
  '&': {
    height: '100%',
    backgroundColor: 'var(--surface)',
    color: 'var(--base-content)',
  },
  '.cm-scroller': { fontFamily: 'var(--editor-font)' },
  '.cm-content': { caretColor: 'var(--brand)' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--brand)' },
  '.cm-selectionBackground, ::selection': {
    backgroundColor: 'color-mix(in oklch, var(--brand) 22%, transparent)',
  },
  '.cm-activeLine': { backgroundColor: 'color-mix(in oklch, var(--brand) 5%, transparent)' },
  '.cm-gutters': {
    backgroundColor: 'var(--surface-sunken)',
    color: 'var(--muted-content)',
    borderRight: '1px solid var(--border)',
  },
  '.cm-activeLineGutter': { backgroundColor: 'var(--base-200)' },
  '.cm-panels': {
    backgroundColor: 'var(--surface-raised)',
    color: 'var(--base-content)',
    borderColor: 'var(--border)',
  },
  '.cm-tooltip': {
    backgroundColor: 'var(--surface-raised)',
    border: '1px solid var(--border)',
    color: 'var(--base-content)',
  },
});

const selectionTheme = EditorView.theme({
  '.cm-content': { fontSize: 'var(--editor-font-size)' },
});

// Keep CodeMirror's syntax colors distinguishable against both editor surfaces.
const sourceHighlightStyle = HighlightStyle.define(
  defaultHighlightStyle.specs.map((spec) => {
    // The default style underlines bold spans (headings); bold alone reads cleaner.
    const isHeading = spec.textDecoration === 'underline' && spec.fontWeight === 'bold';
    const base = isHeading ? { ...spec, textDecoration: undefined } : spec;
    return typeof base.color === 'string'
      ? {
          ...base,
          color: `color-mix(in oklch, ${base.color} var(--syntax-original-weight), var(--base-content))`,
        }
      : base;
  }),
);

const wrapSelection = (view: EditorView, before: string, after = before): boolean => {
  const { from, to } = view.state.selection.main;
  const doc = view.state.doc.toString();
  const selected = doc.slice(from, to);

  if (
    from >= before.length &&
    doc.slice(from - before.length, from) === before &&
    doc.slice(to, to + after.length) === after
  ) {
    view.dispatch({
      changes: { from: from - before.length, to: to + after.length, insert: selected },
      selection: { anchor: from - before.length, head: from - before.length + selected.length },
    });
    return true;
  }

  view.dispatch({
    changes: { from, to, insert: `${before}${selected}${after}` },
    selection: selected
      ? { anchor: from, head: from + before.length + selected.length + after.length }
      : { anchor: from + before.length },
  });
  return true;
};

const insertLink = (view: EditorView): boolean => {
  const { from, to } = view.state.selection.main;
  const selected = view.state.doc.sliceString(from, to) || 'text';
  const insert = `[${selected}](url)`;
  view.dispatch({
    changes: { from, to, insert },
    selection: { anchor: from + selected.length + 3, head: from + selected.length + 6 },
  });
  return true;
};

const prefixLines = (view: EditorView, prefix: string): boolean => {
  const { from, to } = view.state.selection.main;
  const startLine = view.state.doc.lineAt(from);
  const endLine = view.state.doc.lineAt(to);
  const text = view.state.doc.sliceString(startLine.from, endLine.to);
  const next = text
    .split('\n')
    .map((line) => (line.startsWith(prefix) ? line.slice(prefix.length) : `${prefix}${line}`))
    .join('\n');
  view.dispatch({
    changes: { from: startLine.from, to: endLine.to, insert: next },
    selection: { anchor: startLine.from, head: startLine.from + next.length },
  });
  return true;
};

const insertBlock = (view: EditorView, snippet: string): boolean => {
  const { from, to } = view.state.selection.main;
  const prefix = from > 0 && view.state.doc.sliceString(from - 1, from) !== '\n' ? '\n\n' : '';
  const text = `${prefix}${snippet}\n`;
  view.dispatch({
    changes: { from, to, insert: text },
    selection: { anchor: from + text.length },
  });
  return true;
};

const wrapCodeBlock = (view: EditorView): boolean => {
  const { from, to } = view.state.selection.main;
  const selected = view.state.doc.sliceString(from, to);
  const insert = selected ? `\`\`\`\n${selected}\n\`\`\`\n` : '```\ncode\n```\n';
  view.dispatch({
    changes: { from, to, insert },
    selection: selected
      ? { anchor: from, head: from + insert.length }
      : { anchor: from + 4, head: from + 8 },
  });
  return true;
};

const formattingKeymap = [
  { key: 'Mod-b', run: (view: EditorView) => wrapSelection(view, '**') },
  { key: 'Mod-i', run: (view: EditorView) => wrapSelection(view, '*') },
  { key: 'Mod-Shift-x', run: (view: EditorView) => wrapSelection(view, '~~') },
  { key: 'Mod-k', run: insertLink },
];

export default function SourceEditor({
  docId,
  type,
  value,
  origin,
  preferences,
  onChange,
  controller,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const languageCompartment = useRef(new Compartment());
  const wrapCompartment = useRef(new Compartment());
  const gutterCompartment = useRef(new Compartment());
  const vimCompartment = useRef(new Compartment());
  const typeRef = useRef(type);

  onChangeRef.current = onChange;

  const languageExtension = (nextType: DocType): Extension =>
    nextType === 'markdown' ? markdown() : html();

  useEffect(() => {
    if (!host.current) return;

    const extensions: Extension[] = [
      gutterCompartment.current.of(preferences.lineNumbers ? lineNumbers() : []),
      history(),
      drawSelection(),
      dropCursor(),
      indentOnInput(),
      bracketMatching(),
      rectangularSelection(),
      crosshairCursor(),
      highlightActiveLine(),
      highlightActiveLineGutter(),
      highlightSelectionMatches(),
      search({ top: true }),
      syntaxHighlighting(sourceHighlightStyle, { fallback: true }),
      wrapCompartment.current.of(preferences.wordWrap ? EditorView.lineWrapping : []),
      languageCompartment.current.of(languageExtension(type)),
      keymap.of([
        ...defaultKeymap,
        ...historyKeymap,
        ...searchKeymap,
        ...formattingKeymap,
        indentWithTab,
      ]),
      vimCompartment.current.of([]),
      scrollerFocusable,
      EditorView.contentAttributes.of({
        'aria-label': type === 'markdown' ? 'Markdown source editor' : 'HTML source editor',
        'aria-multiline': 'true',
      }),
      theme,
      selectionTheme,
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          // Emit outside the transaction: re-rendering the shell synchronously
          // from a keymap-dispatched transaction re-enters CodeMirror and hangs.
          const next = update.state.doc.toString();
          queueMicrotask(() => onChangeRef.current(next));
        }
      }),
    ];

    const view = new EditorView({
      state: EditorState.create({ doc: value, extensions }),
      parent: host.current,
    });

    viewRef.current = view;

    controller.current = {
      setValue: (next) => {
        const current = view.state.doc.toString();
        if (current === next) return;
        const scroll = view.scrollDOM.scrollTop;
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: next },
          selection: { anchor: Math.min(view.state.selection.main.anchor, next.length) },
        });
        view.scrollDOM.scrollTop = scroll;
      },
      getValue: () => view.state.doc.toString(),
      focus: () => view.focus(),
      goToLine: (line) => {
        const safeLine = Math.max(1, Math.min(line, view.state.doc.lines));
        const info = view.state.doc.line(safeLine);
        view.dispatch({
          selection: { anchor: info.from },
          effects: EditorView.scrollIntoView(info.from, { y: 'center' }),
        });
        view.focus();
      },
      openSearch: () => {
        openSearchPanel(view);
      },
      insertText: (text) => {
        const { from, to } = view.state.selection.main;
        view.dispatch({
          changes: { from, to, insert: text },
          selection: { anchor: from + text.length },
        });
        view.focus();
      },
      runCommand: (command) => {
        if (command === 'undo') undo(view);
        else if (command === 'redo') redo(view);
        else if (command === 'bold') wrapSelection(view, '**');
        else if (command === 'italic') wrapSelection(view, '*');
        else if (command === 'strike') wrapSelection(view, '~~');
        else if (command === 'code') wrapSelection(view, '`');
        else if (command === 'link') insertLink(view);
        else if (command === 'h1') prefixLines(view, '# ');
        else if (command === 'h2') prefixLines(view, '## ');
        else if (command === 'h3') prefixLines(view, '### ');
        else if (command === 'quote') prefixLines(view, '> ');
        else if (command === 'bullet') prefixLines(view, '- ');
        else if (command === 'ordered') prefixLines(view, '1. ');
        else if (command === 'task') prefixLines(view, '- [ ] ');
        else if (command === 'codeblock') wrapCodeBlock(view);
        else if (command === 'table')
          insertBlock(view, '| Column | Column |\n| --- | --- |\n| Text | Text |');
        else if (command === 'rule') insertBlock(view, '---');
        view.focus();
      },
    };

    return () => {
      controller.current = null;
      view.destroy();
      viewRef.current = null;
    };
    // The editor is created once per document; later changes go through compartments.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docId]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    // Never echo our own emission back into the editor: that is what causes
    // source <-> rich feedback loops and cursor resets.
    if (origin === 'source') return;
    if (view.state.doc.toString() === value) return;
    const scroll = view.scrollDOM.scrollTop;
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: value },
    });
    view.scrollDOM.scrollTop = scroll;
  }, [value, origin]);

  useEffect(() => {
    if (typeRef.current === type) return;
    typeRef.current = type;
    viewRef.current?.dispatch({
      effects: languageCompartment.current.reconfigure(languageExtension(type)),
    });
  }, [type]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: wrapCompartment.current.reconfigure(
        preferences.wordWrap ? EditorView.lineWrapping : [],
      ),
    });
  }, [preferences.wordWrap]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: gutterCompartment.current.reconfigure(preferences.lineNumbers ? lineNumbers() : []),
    });
  }, [preferences.lineNumbers]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    if (!preferences.vimKeymap) {
      view.dispatch({ effects: vimCompartment.current.reconfigure([]) });
      return;
    }
    let cancelled = false;
    void import('@replit/codemirror-vim').then(({ vim }) => {
      if (cancelled) return;
      view.dispatch({ effects: vimCompartment.current.reconfigure(vim()) });
    });
    return () => {
      cancelled = true;
    };
  }, [preferences.vimKeymap]);

  return <div class="source-editor" ref={host} />;
}
