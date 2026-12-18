import { useEffect, useRef } from 'preact/hooks';
import { EditorState, Compartment, type Extension } from '@codemirror/state';
import {
  EditorView,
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
  indentOnInput,
  syntaxHighlighting,
} from '@codemirror/language';
import { highlightSelectionMatches, openSearchPanel, search, searchKeymap } from '@codemirror/search';
import type { DocType, EditorPreferences } from '../lib/types';
import type { EditorController } from './controller';

interface Props {
  docId: string;
  type: DocType;
  value: string;
  preferences: EditorPreferences;
  onChange: (value: string) => void;
  controller: { current: EditorController | null };
}

const theme = EditorView.theme({
  '&': {
    height: '100%',
    backgroundColor: 'var(--surface)',
    color: 'var(--base-content)',
  },
  '.cm-scroller': { fontFamily: 'var(--font-mono)' },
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

export default function SourceEditor({
  docId,
  type,
  value,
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
      syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
      wrapCompartment.current.of(preferences.wordWrap ? EditorView.lineWrapping : []),
      languageCompartment.current.of(languageExtension(type)),
      keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap, indentWithTab]),
      theme,
      selectionTheme,
      EditorView.updateListener.of((update) => {
        if (update.docChanged) onChangeRef.current(update.state.doc.toString());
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
        view.dispatch({ changes: { from, to, insert: text }, selection: { anchor: from + text.length } });
        view.focus();
      },
      runCommand: (command) => {
        if (command === 'undo') undo(view);
        if (command === 'redo') redo(view);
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
    if (view.state.doc.toString() === value) return;
    const scroll = view.scrollDOM.scrollTop;
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: value },
    });
    view.scrollDOM.scrollTop = scroll;
  }, [value]);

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
      effects: gutterCompartment.current.reconfigure(
        preferences.lineNumbers ? lineNumbers() : [],
      ),
    });
  }, [preferences.lineNumbers]);

  return <div class="source-editor" ref={host} />;
}
