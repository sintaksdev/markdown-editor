import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentType } from 'preact';
import Toolbar from './components/Toolbar';
import SourceBar from './components/SourceBar';
import Workbench, { type Section } from './components/Workbench';
import EditorTooltip from './components/EditorTooltip';
import StatusBar from './components/StatusBar';
import DropZone from './components/DropZone';
import Toast from './components/Toast';
import DocSwitcher from './components/DocSwitcher';
import SettingsModal from './components/SettingsModal';
import CleanupModal from './components/CleanupModal';
import DiffPanel from './components/DiffPanel';
import OutlineModal from './components/OutlineModal';
import MarkdownHelp from './components/MarkdownHelp';
import MathModal from './components/MathModal';
import MermaidModal from './components/MermaidModal';
import AboutDialog from './components/AboutDialog';
import OpenUrlModal from './components/OpenUrlModal';
import PrivacyDialog from './components/PrivacyDialog';
import EditorContextMenu, { type ContextMenuState } from './components/EditorContextMenu';
import DonateDialog from './components/DonateDialog';
import ShortcutsDialog from './components/ShortcutsDialog';
import HistoryModal from './components/HistoryModal';
import SourceEditor, { type ContentOrigin } from './editors/SourceEditor';
import type { EditorController } from './editors/controller';
import { useLazyComponent } from './lib/useLazyComponent';
import { setFenceLanguage } from './lib/fences';
import { findShortcut } from './lib/shortcuts';
import { sanitizeClipboardHtml } from './lib/pasteText';
import { detectType } from './lib/detectType';
import { extractUrlFromLocation, fetchRemoteFile } from './lib/remoteFile';
import {
  imageFileToEmbed,
  isTextDocument,
  mediaFromDataTransfer,
  mediaKindOf,
  mediaSnippet,
  pickMediaFile,
  type MediaEmbed,
} from './lib/media';
import {
  downloadText,
  openFileDialog,
  pickFileHandle,
  pickSaveHandle,
  readClipboardRich,
  readClipboardText,
  readDroppedFile,
  supportsFileSystemAccess,
  writeFileHandle,
  type OpenedFile,
} from './lib/fileIO';
import type { DocType, EditorPreferences, Snapshot, ViewMode } from './lib/types';
import {
  activeDocument,
  activeId,
  deleteDocument,
  documents,
  duplicateDocument,
  flushPending,
  initialize,
  newDocument,
  openDocument,
  openWelcomeGuide,
  preferences,
  ready,
  renameDocument,
  restoreSnapshot,
  saveState,
  setDocumentType,
  setModeForViewport,
  setPreference,
  snapshotCurrent,
  snapshots,
  updateContent,
  updateDocument,
} from './state/store';
import { requestPersistentStorage } from './state/storage';
import { usePwa } from './state/pwa';

type Panel =
  | 'docs'
  | 'settings'
  | 'cleanup'
  | 'diff'
  | 'outline'
  | 'history'
  | 'help'
  | 'shortcuts'
  | 'donate'
  | 'math'
  | 'mermaid'
  | 'open-url'
  | 'privacy'
  | 'about'
  | null;

interface RichEditorProps {
  docId: string;
  value: string;
  origin: ContentOrigin;
  preferences: EditorPreferences;
  onChange: (value: string) => void;
  controller: { current: EditorController | null };
  onNotify?: (message: string, tone?: 'info' | 'error') => void;
}

interface LoadedRichEditor {
  type: DocType;
  Component: ComponentType<RichEditorProps>;
}

interface ToastState {
  id: number;
  message: string;
  tone?: 'info' | 'error';
  actionLabel?: string;
  onAction?: () => void;
}

const isDesktopViewport = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(min-width: 900px)').matches;

const loadPreviewPane = () => import('./editors/PreviewPane');

export default function App() {
  const doc = activeDocument.value;
  const prefs = preferences.value;
  const [panel, setPanel] = useState<Panel>(null);
  const [isDesktop, setIsDesktop] = useState(isDesktopViewport);
  const [richEditor, setRichEditor] = useState<LoadedRichEditor | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [fileHandle, setFileHandle] = useState<FileSystemFileHandle | null>(null);
  const [sourceBackup, setSourceBackup] = useState<{
    id: string;
    type: DocType;
    content: string;
  } | null>(null);
  const [allowRemoteMedia, setAllowRemoteMedia] = useState(false);
  const [sectionRequest, setSectionRequest] = useState<{ section: Section; n: number } | null>(
    null,
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const contentOrigin = useRef<ContentOrigin>('external');

  const sourceController = useRef<EditorController | null>(null);
  const richController = useRef<EditorController | null>(null);
  const sourcePane = useRef<HTMLDivElement>(null);
  const richPane = useRef<HTMLDivElement>(null);
  const persistedOnce = useRef(false);
  const pendingRemoteUrl = useRef<string | null>(
    typeof window === 'undefined'
      ? null
      : (window.__linkedDocumentUrl ?? extractUrlFromLocation(window.location)),
  );

  const pwa = usePwa();

  const mode: ViewMode = useMemo(() => {
    if (!isDesktop) return prefs.mobileMode === 'split' ? 'source' : prefs.mobileMode;
    return prefs.desktopMode;
  }, [isDesktop, prefs.mobileMode, prefs.desktopMode]);

  const showSource = mode === 'source' || mode === 'split';
  const showRich = mode === 'wysiwyg' || mode === 'split';
  const showPreview = mode === 'preview';
  const isSplit = isDesktop && mode === 'split';

  const PreviewPane = useLazyComponent<{
    type: DocType;
    content: string;
    allowRemoteMedia?: boolean;
    previewWidth?: EditorPreferences['previewWidth'];
    onLanguageChange?: (index: number, language: string) => void;
  }>(loadPreviewPane, showPreview);

  const notify = (message: string, options?: Omit<ToastState, 'id' | 'message'>) => {
    setToast({ id: Date.now(), message, ...options });
  };

  useEffect(() => {
    void initialize();
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 900px)');
    const update = () => setIsDesktop(media.matches);
    update();
    media.addEventListener('change', update);
    window.addEventListener('resize', update);
    return () => {
      media.removeEventListener('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = prefs.theme === 'system' ? (media.matches ? 'dark' : 'light') : prefs.theme;
      root.dataset.theme = resolved;
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [prefs.theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--editor-font-size', `${prefs.fontSize}px`);
    root.style.setProperty(
      '--editor-font',
      prefs.fontFamily === 'mono' ? 'var(--font-mono)' : 'var(--font-sans)',
    );
  }, [prefs.fontSize, prefs.fontFamily]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Follow the visual viewport so the layout shrinks with the mobile keyboard
  // instead of hiding the status bar and toolbar behind it.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      document.documentElement.style.setProperty(
        '--app-height',
        `${Math.round(viewport.height)}px`,
      );
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, []);

  useEffect(() => {
    const onHide = () => void flushPending();
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, []);

  useEffect(() => {
    if (persistedOnce.current) return;
    const request = () => {
      persistedOnce.current = true;
      void requestPersistentStorage();
    };
    window.addEventListener('pointerdown', request, { once: true });
    return () => window.removeEventListener('pointerdown', request);
  }, []);

  // Lazy-load the rich text engine only when the current layout needs it.
  useEffect(() => {
    const docType = doc?.type;
    if (!docType || !showRich) return;
    if (richEditor?.type === docType) return;
    let cancelled = false;
    const loader =
      docType === 'markdown'
        ? import('./editors/MarkdownWysiwyg')
        : import('./editors/HtmlWysiwyg');
    void loader.then((module) => {
      if (cancelled) return;
      setRichEditor({ type: docType, Component: module.default });
    });
    return () => {
      cancelled = true;
    };
  }, [doc?.type, showRich, richEditor?.type]);

  useEffect(() => {
    setSourceBackup(null);
  }, [doc?.id, doc?.type, showRich]);

  useEffect(() => {
    setFileHandle(null);
  }, [doc?.id]);

  const typeFromName = (name: string, content: string): DocType => {
    if (/\.html?$/i.test(name)) return 'html';
    if (/\.(md|markdown|mdown|txt)$/i.test(name)) return 'markdown';
    return detectType(content);
  };

  const loadDocument = (file: OpenedFile, handle?: FileSystemFileHandle | null) => {
    const type = typeFromName(file.name, file.content);
    const created = newDocument(type, file.content, file.name);
    updateDocument(created.id, { originalContent: file.content });
    setFileHandle(handle ?? null);
    setPanel(null);
    notify(`Opened ${file.name}`, { tone: 'info' });
    return created;
  };

  const handleOpen = async () => {
    if (supportsFileSystemAccess()) {
      const handle = await pickFileHandle();
      if (handle) {
        const file = await handle.getFile();
        loadDocument({ name: file.name, content: await file.text() }, handle);
        return;
      }
    }
    const file = await openFileDialog();
    if (file) loadDocument(file);
  };

  const handlePaste = async () => {
    const text = await readClipboardText();
    if (!text || !text.trim()) {
      notify('Clipboard is empty or access was denied. Paste directly into the editor instead.', {
        tone: 'error',
      });
      return;
    }
    const type = detectType(text);
    const created = newDocument(type, text, type === 'markdown' ? 'pasted.md' : 'pasted.html');
    updateDocument(created.id, { originalContent: text });
    notify(`Pasted as ${type === 'markdown' ? 'Markdown' : 'HTML'}`);
  };

  // The toolbar buttons steal focus, so remember which editor pane was used last.
  const lastPane = useRef<'source' | 'rich' | null>(null);

  useEffect(() => {
    const track = (event: FocusEvent) => {
      const target = event.target as Node | null;
      if (sourcePane.current?.contains(target)) lastPane.current = 'source';
      else if (richPane.current?.contains(target)) lastPane.current = 'rich';
    };
    document.addEventListener('focusin', track);
    return () => document.removeEventListener('focusin', track);
  }, []);

  const editorTarget = (): 'source' | 'rich' | null => {
    if (lastPane.current === 'rich' && showRich) return 'rich';
    if (lastPane.current === 'source' && showSource) return 'source';
    return showSource ? 'source' : showRich ? 'rich' : null;
  };

  const handlePasteAtCursor = async (kind: 'rich' | 'plain') => {
    const current = activeDocument.value;
    if (!current) return;
    const clip =
      kind === 'rich' ? await readClipboardRich() : { text: await readClipboardText(), html: null };
    const text = clip.text ?? '';
    const html =
      kind === 'rich' && clip.html?.trim() ? await sanitizeClipboardHtml(clip.html) : null;
    if (!text.trim() && !html?.trim()) {
      notify('Clipboard is empty or access was denied. Use Ctrl/Cmd+V in the editor instead.', {
        tone: 'error',
      });
      return;
    }

    const target = editorTarget();
    if (target === 'rich') {
      if (html) richController.current?.insertHtml?.(html);
      else richController.current?.insertText?.(text);
    } else {
      let insert = text;
      if (html) {
        insert =
          current.type === 'markdown'
            ? await (await import('./lib/htmlToMd')).htmlToMarkdown(html)
            : html;
      }
      if (target === 'source') sourceController.current?.insertText?.(insert);
      else applyExternalContent(`${current.content.trimEnd()}\n\n${insert.trim()}\n`);
    }
    notify(
      kind === 'plain' ? 'Pasted as plain text' : html ? 'Pasted with formatting' : 'Pasted text',
    );
  };

  const insertEmbed = (embed: MediaEmbed) => {
    const current = activeDocument.value;
    if (!current) return;

    const richFocused = Boolean(richPane.current?.contains(document.activeElement));
    if (showRich && richFocused && richController.current?.insertMedia) {
      richController.current.insertMedia?.(embed);
      return;
    }
    if (showSource && sourceController.current?.insertText) {
      sourceController.current.insertText(`\n${mediaSnippet(embed, current.type)}\n`);
      return;
    }
    if (showRich && richController.current?.insertMedia) {
      richController.current.insertMedia?.(embed);
      return;
    }
    applyExternalContent(`${current.content.trimEnd()}\n\n${mediaSnippet(embed, current.type)}\n`);
  };

  const embedMediaFiles = async (files: File[]) => {
    for (const file of files.slice(0, 6)) {
      const result = await imageFileToEmbed(file);
      if ('error' in result) {
        notify(result.error, { tone: 'error' });
        continue;
      }
      insertEmbed(result.embed);
    }
  };

  const handleInsertMedia = async () => {
    const file = await pickMediaFile();
    if (file) await embedMediaFiles([file]);
  };

  const embedRef = useRef(embedMediaFiles);
  embedRef.current = embedMediaFiles;

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const files = mediaFromDataTransfer(event.clipboardData);
      if (files.length === 0) return;
      event.preventDefault();
      event.stopPropagation();
      void embedRef.current(files);
    };
    window.addEventListener('paste', onPaste, true);
    return () => window.removeEventListener('paste', onPaste, true);
  }, []);

  const handleDrop = async (files: File[]) => {
    const media = files.filter((file) => mediaKindOf(file) !== null);
    if (media.length > 0) {
      await embedMediaFiles(media);
      return;
    }
    const file = files.find(isTextDocument) ?? files[0];
    if (!file) return;
    loadDocument(await readDroppedFile(file));
  };

  const handleCopy = async (mode: 'markdown' | 'rich' | 'plain') => {
    const current = activeDocument.value;
    if (!current) return;
    const { copyDocumentAs } = await import('./lib/clipboard');
    const ok = await copyDocumentAs(current, mode);
    notify(
      ok ? `Copied as ${mode === 'rich' ? 'rich HTML' : mode}` : 'Clipboard access was denied',
      {
        tone: ok ? 'info' : 'error',
      },
    );
  };

  const handleDownload = () => {
    if (!doc) return;
    downloadText(doc.name, doc.content, doc.type);
  };

  const handleExportHtml = async () => {
    if (!doc) return;
    if (doc.type === 'html') {
      downloadText(doc.name, doc.content, 'html');
      return;
    }
    const [{ markdownToStandaloneHtml }, { default: tokens }, { default: previewCss }] =
      await Promise.all([
        import('./lib/markdown'),
        import('./styles/tokens.css?raw'),
        import('./styles/preview.css?raw'),
      ]);
    const baseName = doc.name.replace(/\.(md|markdown)$/i, '');
    downloadText(
      `${baseName}.html`,
      markdownToStandaloneHtml(doc.content, baseName, `${tokens}\n${previewCss}`),
      'html',
    );
  };

  const handleConvertToMarkdown = async () => {
    if (!doc) return;
    const { htmlToMarkdown } = await import('./lib/htmlToMd');
    const markdown = await htmlToMarkdown(doc.content);
    void snapshotCurrent('pre-cleanup');
    setDocumentType('markdown');
    applyExternalContent(markdown);
    setRichEditor(null);
    notify('Converted HTML to Markdown');
  };

  const handleConvertToHtml = async () => {
    if (!doc) return;
    const [{ markdownToStandaloneHtml }, { default: tokens }, { default: previewCss }] =
      await Promise.all([
        import('./lib/markdown'),
        import('./styles/tokens.css?raw'),
        import('./styles/preview.css?raw'),
      ]);
    const baseName = doc.name.replace(/\.(md|markdown)$/i, '');
    void snapshotCurrent('pre-cleanup');
    setDocumentType('html');
    applyExternalContent(
      markdownToStandaloneHtml(doc.content, baseName, `${tokens}\n${previewCss}`),
    );
    setRichEditor(null);
    notify('Converted Markdown to HTML');
  };

  const handlePrint = () => {
    if (!doc) return;
    setModeForViewport('preview', isDesktop);
    setTimeout(() => window.print(), 250);
  };

  const handleSaveInPlace = async () => {
    if (!doc) return;
    let handle = fileHandle;
    if (!handle) {
      handle = await pickSaveHandle(doc.name);
      if (!handle) {
        downloadText(doc.name, doc.content, doc.type);
        return;
      }
      setFileHandle(handle);
    }
    const ok = await writeFileHandle(handle, doc.content);
    notify(ok ? `Saved ${handle.name}` : 'Could not write to that file', {
      tone: ok ? 'info' : 'error',
    });
  };

  const handleTypeChange = (type: DocType) => {
    setDocumentType(type);
    setRichEditor(null);
  };

  const handleCleanupApply = (next: string) => {
    void snapshotCurrent('pre-cleanup');
    applyExternalContent(next);
    notify('Cleaned AI output applied');
  };

  const handleOutlineJump = (index: number, entry: { line: number }) => {
    if (showSource) {
      sourceController.current?.goToLine(entry.line);
      return;
    }
    if (showRich) {
      richController.current?.goToHeading?.(index);
      return;
    }
    setModeForViewport('source', isDesktop);
    setTimeout(() => sourceController.current?.goToLine(entry.line), 50);
  };

  // One click switches between the two explicit themes; "system" remains in Settings.
  const cycleTheme = () => {
    const resolved = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    setPreference('theme', resolved === 'dark' ? 'light' : 'dark');
  };

  const handleSourceChange = (value: string) => {
    contentOrigin.current = 'source';
    setSourceBackup(null);
    updateContent(value);
  };

  const handleRichChange = (value: string) => {
    const current = activeDocument.value;
    if (current && value !== current.content) {
      setSourceBackup((backup) =>
        backup?.id === current.id && backup.type === current.type
          ? backup
          : { id: current.id, type: current.type, content: current.content },
      );
    }
    contentOrigin.current = 'rich';
    updateContent(value);
    if (sourcePane.current?.contains(document.activeElement)) return;
    sourceController.current?.setValue(value);
  };

  const applyExternalContent = (value: string) => {
    contentOrigin.current = 'external';
    setSourceBackup(null);
    updateContent(value);
  };

  const insertSnippet = (snippet: string) => {
    const current = activeDocument.value;
    if (!current) return;
    if (showSource && sourceController.current?.insertText) {
      sourceController.current.insertText(snippet);
      notify('Inserted snippet at the cursor');
      return;
    }
    if (showRich && richController.current?.insertText) {
      richController.current.insertText(snippet);
      notify('Inserted snippet at the cursor');
      return;
    }
    applyExternalContent(`${current.content.trimEnd()}\n\n${snippet.trimEnd()}\n`);
    notify('Added snippet at the end of the document');
  };

  const openContextMenu = (pane: 'source' | 'rich') => (event: MouseEvent) => {
    event.preventDefault();
    lastPane.current = pane;
    const selection = window.getSelection()?.toString() ?? '';
    setContextMenu({
      x: event.clientX,
      y: event.clientY,
      pane,
      hasSelection: selection.length > 0,
    });
  };

  const runContextCommand = (command: string) => {
    const target = contextMenu?.pane ?? editorTarget();
    if (target === 'rich') richController.current?.runCommand?.(command);
    else if (target === 'source') sourceController.current?.runCommand?.(command);
  };

  const openMathHelper = () => {
    const target = contextMenu?.pane ?? editorTarget();
    if (target === 'rich' && doc?.type === 'markdown' && richController.current?.runCommand) {
      richController.current.runCommand('math');
      return;
    }
    setPanel('math');
  };

  const openMermaidHelper = () => {
    const target = contextMenu?.pane ?? editorTarget();
    if (target === 'rich' && doc?.type === 'markdown' && richController.current?.runCommand) {
      richController.current.runCommand('diagram');
      return;
    }
    setPanel('mermaid');
  };

  const runShortcut = (id: string) => {
    if (!ready.value) return;
    switch (id) {
      case 'save':
        void handleSaveInPlace();
        break;
      case 'open':
        void handleOpen();
        break;
      case 'new':
        newDocument('markdown');
        notify('New Markdown document');
        break;
      case 'export':
        setSectionRequest((previous) => ({ section: 'export', n: (previous?.n ?? 0) + 1 }));
        if (!isDesktop) setMenuOpen(true);
        break;
      case 'find':
        sourceController.current?.openSearch();
        break;
      case 'markdown-help':
        setPanel('help');
        break;
      case 'shortcuts':
        setPanel('shortcuts');
        break;
      default:
        break;
    }
  };

  const shortcutRunner = useRef({ run: runShortcut, showSource });
  shortcutRunner.current = { run: runShortcut, showSource };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const shortcut = findShortcut(event);
      if (!shortcut) return;

      // App actions still work from the document name or a search field, but
      // formatting and find belong to the editors and their own focus.
      const target = event.target as HTMLElement | null;
      const inField = Boolean(target?.closest('input, textarea, select'));
      if (inField && !shortcut.allowInInputs) return;
      if (shortcut.app === false) return;
      if (shortcut.id === 'find' && !shortcutRunner.current.showSource) return;

      event.preventDefault();
      shortcutRunner.current.run(shortcut.id);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // PWA share target and file handler launch queue.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('share') === '1') {
      const shared = [params.get('text') ?? '', params.get('url') ?? '']
        .filter(Boolean)
        .join('\n\n');
      if (shared.trim()) {
        newDocument(detectType(shared), shared, 'shared.md');
        window.history.replaceState({}, '', '/');
      }
    }

    if (window.launchQueue) {
      window.launchQueue.setConsumer((launchParams) => {
        void (async () => {
          for (const handle of launchParams.files ?? []) {
            const file = await handle.getFile();
            loadDocument({ name: file.name, content: await file.text() }, handle);
          }
        })();
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load a document linked via `?url=...` or `/https://...` once storage is ready.
  useEffect(() => {
    if (!ready.value || !pendingRemoteUrl.current) return;
    const rawUrl = pendingRemoteUrl.current;
    pendingRemoteUrl.current = null;
    window.history.replaceState({}, '', '/');

    notify('Loading file from URL…');
    void fetchRemoteFile(rawUrl).then((result) => {
      if ('error' in result) {
        notify(result.error, { tone: 'error' });
        return;
      }
      loadDocument({ name: result.name, content: result.content });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready.value]);

  if (!ready.value || !doc) {
    return (
      <div class="app">
        <div class="empty-hint">
          <p>Loading your local workspace…</p>
        </div>
      </div>
    );
  }

  const RichEditor = richEditor?.type === doc.type ? richEditor.Component : null;
  const richReady = Boolean(RichEditor);
  const canRestoreSource = Boolean(
    sourceBackup &&
    sourceBackup.id === doc.id &&
    sourceBackup.type === doc.type &&
    sourceBackup.content !== doc.content,
  );

  return (
    <div class="app">
      <Toolbar
        doc={doc}
        mode={mode}
        isDesktop={isDesktop}
        onModeChange={(next) => setModeForViewport(next, isDesktop)}
        onRename={(name) => renameDocument(doc.id, name)}
        menuOpen={menuOpen}
        onMenuToggle={() => setMenuOpen((open) => !open)}
      />
      <Workbench
        doc={doc}
        documents={documents.value}
        isDesktop={isDesktop}
        onOpenPanel={setPanel}
        onSelectDocument={openDocument}
        onNewHtml={() => newDocument('html')}
        onOpenWelcomeGuide={openWelcomeGuide}
        onInsertMedia={() => void handleInsertMedia()}
        onTypeChange={handleTypeChange}
        onConvert={() =>
          void (doc.type === 'html' ? handleConvertToMarkdown() : handleConvertToHtml())
        }
        onCopy={(mode) => void handleCopy(mode)}
        onDownload={handleDownload}
        onExportHtml={() => void handleExportHtml()}
        onPrint={handlePrint}
        onSaveInPlace={() => void handleSaveInPlace()}
        onInstall={pwa.install}
        onInsertSnippet={insertSnippet}
        canInstall={pwa.canInstall}
        hasFileHandle={fileHandle !== null}
        sectionRequest={sectionRequest}
        theme={prefs.theme}
        menuOpen={menuOpen && !isDesktop}
        onMenuClose={() => setMenuOpen(false)}
        onNew={() => newDocument('markdown')}
        onOpen={() => void handleOpen()}
        onPasteAtCursor={(kind) => void handlePasteAtCursor(kind)}
        onPasteNew={() => void handlePaste()}
        onToggleTheme={cycleTheme}
        onDonate={() => setPanel('donate')}
      >
        <main class="workspace" data-layout={isDesktop && mode === 'split' ? 'split' : 'single'}>
          {showSource ? (
            <section
              class="pane"
              ref={sourcePane}
              aria-label={doc.type === 'markdown' ? 'Markdown source' : 'HTML source'}
            >
              {isSplit ? (
                <div class="pane__head">
                  {doc.type === 'markdown' ? 'Markdown source' : 'HTML source'}
                </div>
              ) : null}
              <SourceBar
                markdown={doc.type === 'markdown'}
                onCommand={(command) => sourceController.current?.runCommand?.(command)}
                onUndo={() => sourceController.current?.runCommand?.('undo')}
                onRedo={() => sourceController.current?.runCommand?.('redo')}
                onFind={() => sourceController.current?.openSearch()}
                onHelp={() => setPanel('help')}
                onInsertMath={doc.type === 'markdown' ? () => setPanel('math') : undefined}
                onInsertMermaid={doc.type === 'markdown' ? () => setPanel('mermaid') : undefined}
              />

              <div
                class="pane__body pane__body--flush"
                onContextMenu={openContextMenu('source')}
              >
                <SourceEditor
                  docId={`${doc.id}-${doc.type}`}
                  type={doc.type}
                  value={doc.content}
                  origin={contentOrigin.current}
                  preferences={prefs}
                  onChange={handleSourceChange}
                  controller={sourceController}
                />
              </div>
            </section>
          ) : null}

          {showRich ? (
            <section class="pane" ref={richPane} aria-label="Visual editor">
              {isSplit ? <div class="pane__head">Visual editor</div> : null}
              {canRestoreSource ? (
                <div class="pane__notice">
                  <span>Visual edits changed the source.</span>
                  <button
                    type="button"
                    class="link-button"
                    data-tooltip="Restore the source from before your visual edits"
                    onClick={() => {
                      if (!sourceBackup) return;
                      if (!window.confirm('Discard visual edits and restore the earlier source?'))
                        return;
                      void snapshotCurrent('manual');
                      applyExternalContent(sourceBackup.content);
                      notify('Restored source before visual edits');
                    }}
                  >
                    Restore pre-edit source
                  </button>
                </div>
              ) : null}
              <div class="pane__body pane__body--flush" onContextMenu={openContextMenu('rich')}>
                {RichEditor && richReady ? (
                  <RichEditor
                    key={`${doc.id}-${doc.type}`}
                    docId={`${doc.id}-${doc.type}`}
                    value={doc.content}
                    origin={contentOrigin.current}
                    preferences={prefs}
                    onChange={handleRichChange}
                    controller={richController}
                    onNotify={(message, tone) => notify(message, { tone })}
                  />
                ) : (
                  <p class="pane__loading">Loading editor…</p>
                )}
              </div>
            </section>
          ) : null}

          {showPreview ? (
            <section class="pane" data-print="true" aria-label="Rendered preview">
              {doc.type === 'html' ? (
                <div class="pane__notice">
                  <span>Scripts and network access are blocked in this preview.</span>
                  <button
                    type="button"
                    class="link-button"
                    aria-pressed={allowRemoteMedia}
                    data-tooltip="Allow remote images and media in the sandboxed preview"
                    onClick={() => setAllowRemoteMedia((value) => !value)}
                  >
                    Remote media: {allowRemoteMedia ? 'on' : 'off'}
                  </button>
                </div>
              ) : null}
              <div class="pane__body">
                {PreviewPane ? (
                  <PreviewPane
                    type={doc.type}
                    content={doc.content}
                    allowRemoteMedia={allowRemoteMedia}
                    previewWidth={prefs.previewWidth}
                    onLanguageChange={(index, language) => {
                      applyExternalContent(setFenceLanguage(doc.content, index, language));
                    }}
                  />
                ) : (
                  <p class="pane__loading">Loading preview…</p>
                )}
              </div>
            </section>
          ) : null}
        </main>
      </Workbench>

      <StatusBar content={doc.content} type={doc.type} saveState={saveState.value} />

      <EditorTooltip />
      <DropZone onFiles={(files) => void handleDrop(files)} />

      {panel === 'docs' ? (
        <DocSwitcher
          documents={documents.value}
          activeId={activeId.value}
          onSelect={openDocument}
          onOpenWelcomeGuide={() => {
            openWelcomeGuide();
            setPanel(null);
          }}
          onNew={(type) => {
            newDocument(type);
            setPanel(null);
          }}
          onDuplicate={(id) => duplicateDocument(id)}
          onDelete={deleteDocument}
          onRename={renameDocument}
          onClose={() => setPanel(null)}
        />
      ) : null}

      {panel === 'settings' ? (
        <SettingsModal
          preferences={prefs}
          onChange={setPreference}
          onRequestPersistentStorage={() => {
            void requestPersistentStorage().then((granted) =>
              notify(granted ? 'Persistent storage granted' : 'Storage request was not granted'),
            );
          }}
          onOpenShortcuts={() => setPanel('shortcuts')}
          onOpenAbout={() => setPanel('about')}
          needRefresh={pwa.needRefresh}
          onCheckUpdates={pwa.checkForUpdates}
          onApplyUpdate={pwa.update}
          onClose={() => setPanel(null)}
        />
      ) : null}

      {panel === 'cleanup' ? (
        <CleanupModal
          content={doc.content}
          type={doc.type}
          onApply={handleCleanupApply}
          onClose={() => setPanel(null)}
        />
      ) : null}

      {panel === 'diff' && doc.originalContent ? (
        <DiffPanel
          original={doc.originalContent}
          current={doc.content}
          onRevert={(next) => {
            applyExternalContent(next);
            notify('Document updated from diff');
          }}
          onClose={() => setPanel(null)}
        />
      ) : null}

      {panel === 'outline' ? (
        <OutlineModal
          content={doc.content}
          type={doc.type}
          onJump={handleOutlineJump}
          onClose={() => setPanel(null)}
        />
      ) : null}

      {panel === 'help' ? (
        <MarkdownHelp
          onInsert={insertSnippet}
          onOpenShortcuts={() => setPanel('shortcuts')}
          onOpenPrivacy={() => setPanel('privacy')}
          onOpenAbout={() => setPanel('about')}
          onClose={() => setPanel(null)}
        />
      ) : null}

      {panel === 'math' ? (
        <MathModal
          onSave={(latex, display) =>
            insertSnippet(display ? `$$\n${latex}\n$$\n` : `$${latex}$`)
          }
          onClose={() => setPanel(null)}
        />
      ) : null}

      {panel === 'mermaid' ? (
        <MermaidModal
          onSave={(code) => insertSnippet(`\`\`\`mermaid\n${code}\n\`\`\`\n`)}
          onClose={() => setPanel(null)}
        />
      ) : null}

      {panel === 'open-url' ? (
        <OpenUrlModal
          onLoaded={(file) => loadDocument({ name: file.name, content: file.content })}
          onClose={() => setPanel(null)}
        />
      ) : null}

      {panel === 'privacy' ? <PrivacyDialog onClose={() => setPanel(null)} /> : null}

      {panel === 'about' ? (
        <AboutDialog
          onClose={() => setPanel(null)}
          onOpenHelp={() => setPanel('help')}
          onOpenPrivacy={() => setPanel('privacy')}
        />
      ) : null}

      {contextMenu ? (
        <EditorContextMenu
          menu={contextMenu}
          docType={doc.type}
          onCommand={runContextCommand}
          onInsertMath={openMathHelper}
          onInsertMermaid={openMermaidHelper}
          onInsertMedia={() => void handleInsertMedia()}
          onClose={() => setContextMenu(null)}
        />
      ) : null}

      {panel === 'shortcuts' ? <ShortcutsDialog onClose={() => setPanel(null)} /> : null}
      {panel === 'donate' ? (
        <DonateDialog
          onClose={() => setPanel(null)}
          onOpenPrivacy={() => setPanel('privacy')}
        />
      ) : null}

      {panel === 'history' ? (
        <HistoryModal
          snapshots={snapshots.value}
          onRestore={(snapshot: Snapshot) => {
            contentOrigin.current = 'external';
            restoreSnapshot(snapshot);
            notify('Snapshot restored');
          }}
          onSnapshot={() => {
            void snapshotCurrent('manual').then(() => notify('Snapshot saved'));
          }}
          onClose={() => setPanel(null)}
        />
      ) : null}

      <div class="toasts">
        {pwa.needRefresh ? (
          <Toast
            message="A new version is available."
            actionLabel="Reload"
            onAction={pwa.update}
            onDismiss={pwa.dismissUpdate}
          />
        ) : null}
        {pwa.offlineReady ? (
          <Toast message="Ready to work offline." onDismiss={pwa.dismissOffline} />
        ) : null}
        {toast ? (
          <Toast
            key={toast.id}
            message={toast.message}
            tone={toast.tone}
            actionLabel={toast.actionLabel}
            onAction={toast.onAction}
            onDismiss={() => setToast(null)}
          />
        ) : null}
      </div>
    </div>
  );
}
