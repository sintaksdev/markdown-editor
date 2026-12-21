import { computed, signal } from '@preact/signals';
import {
  DEFAULT_PREFERENCES,
  createDocument,
  createId,
  type DocType,
  type DocumentRecord,
  type EditorPreferences,
  type Snapshot,
} from '../lib/types';
import {
  addSnapshot,
  loadDocuments,
  loadPreferences,
  loadSnapshots,
  removeDocument,
  saveDocument,
  savePreferences,
} from './storage';

const WELCOME = `# Welcome to Sintaks.dev Editor

A lightweight, offline-first place to clean up Markdown and HTML from AI assistants.

## What to try

- Paste a chat response with **Cmd/Ctrl+V** and the editor picks Markdown or HTML for you.
- Switch between Source, WYSIWYG, Split, and Preview.
- Use **Clean AI output** to strip "Sure, here's..." preambles and fix heading levels.
- Everything autosaves to this browser. Nothing is uploaded.

## Markdown round-trip

| Feature | Status |
| --- | --- |
| GFM tables | supported |
| Task lists | supported |
| Fenced code | supported |

- [x] Tables survive WYSIWYG edits
- [x] Code blocks keep their language tag
- [ ] Your own document

\`\`\`ts
const clean = (markdown: string) => markdown.trim();
\`\`\`

> Tip: press Cmd/Ctrl+S to save in place when your browser supports the File System Access API.
`;

export const documents = signal<DocumentRecord[]>([]);
export const activeId = signal<string | null>(null);
export const preferences = signal<EditorPreferences>(DEFAULT_PREFERENCES);
export const saveState = signal<'saved' | 'saving' | 'dirty' | 'error'>('saved');
export const ready = signal(false);
export const snapshots = signal<Snapshot[]>([]);

export const activeDocument = computed<DocumentRecord | null>(
  () => documents.value.find((doc) => doc.id === activeId.value) ?? null,
);

const pending = new Map<string, DocumentRecord>();
let flushTimer: ReturnType<typeof setTimeout> | undefined;

const PREFS_KEY = 'sintaks-editor-preferences';

const readLocalPreferences = (): EditorPreferences | null => {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? (JSON.parse(raw) as EditorPreferences) : null;
  } catch {
    return null;
  }
};

const flush = async () => {
  if (pending.size === 0) return;
  const entries = [...pending.values()];
  pending.clear();
  saveState.value = 'saving';
  const results = await Promise.all(entries.map((doc) => saveDocument(doc)));
  saveState.value = results.every(Boolean) ? 'saved' : 'error';
};

const queueSave = (doc: DocumentRecord) => {
  pending.set(doc.id, doc);
  saveState.value = 'dirty';
  clearTimeout(flushTimer);
  flushTimer = setTimeout(() => void flush(), 300);
};

export const flushPending = async (): Promise<void> => {
  clearTimeout(flushTimer);
  await flush();
};

// Preferences are tiny and rare, so they are mirrored to localStorage (synchronous,
// survives an instant reload) and written to IndexedDB (durable, larger quota).
const persistPreferences = () => {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(preferences.value));
  } catch {
    // private mode / quota: IndexedDB below is the fallback
  }
  void savePreferences(preferences.value);
};

export const initialize = async (): Promise<void> => {
  const [storedDocuments, storedPreferences] = await Promise.all([
    loadDocuments(),
    loadPreferences(),
  ]);

  const merged: EditorPreferences = {
    ...DEFAULT_PREFERENCES,
    ...(storedPreferences ?? {}),
    ...(readLocalPreferences() ?? {}),
  };
  preferences.value = merged;

  if (storedDocuments.length === 0) {
    const welcome = createDocument('markdown', WELCOME, 'welcome.md');
    documents.value = [welcome];
    activeId.value = welcome.id;
    await saveDocument(welcome);
  } else {
    documents.value = storedDocuments.sort((a, b) => b.updatedAt - a.updatedAt);
    const last = merged.lastDocumentId;
    const target = documents.value.find((doc) => doc.id === last) ?? documents.value[0] ?? null;
    activeId.value = target?.id ?? null;
  }

  if (activeId.value) {
    preferences.value = { ...preferences.value, lastDocumentId: activeId.value };
    void loadSnapshotsFor(activeId.value);
  }

  ready.value = true;
};

export const openDocument = (id: string): void => {
  if (!documents.value.some((doc) => doc.id === id)) return;
  activeId.value = id;
  preferences.value = { ...preferences.value, lastDocumentId: id };
  persistPreferences();
  void loadSnapshotsFor(id);
};

export const newDocument = (type: DocType = 'markdown', content = '', name?: string): DocumentRecord => {
  const doc = createDocument(type, content, name);
  documents.value = [doc, ...documents.value];
  activeId.value = doc.id;
  preferences.value = { ...preferences.value, lastDocumentId: doc.id };
  persistPreferences();
  void saveDocument(doc);
  return doc;
};

export const updateContent = (content: string): void => {
  const current = activeDocument.value;
  if (!current || current.content === content) return;
  const next: DocumentRecord = { ...current, content, updatedAt: Date.now() };
  documents.value = documents.value.map((doc) => (doc.id === next.id ? next : doc));
  queueSave(next);
};

export const updateDocument = (id: string, patch: Partial<DocumentRecord>): void => {
  const current = documents.value.find((doc) => doc.id === id);
  if (!current) return;
  const next: DocumentRecord = { ...current, ...patch, updatedAt: Date.now() };
  documents.value = documents.value.map((doc) => (doc.id === id ? next : doc));
  queueSave(next);
};

export const renameDocument = (id: string, name: string): void => {
  const trimmed = name.trim();
  if (!trimmed) return;
  updateDocument(id, { name: trimmed });
};

export const duplicateDocument = (id: string): DocumentRecord | null => {
  const source = documents.value.find((doc) => doc.id === id);
  if (!source) return null;
  const dot = source.name.lastIndexOf('.');
  const base = dot > 0 ? source.name.slice(0, dot) : source.name;
  const extension = dot > 0 ? source.name.slice(dot) : source.type === 'markdown' ? '.md' : '.html';
  const copy: DocumentRecord = {
    ...source,
    id: createId(),
    name: `${base}-copy${extension}`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  documents.value = [copy, ...documents.value];
  activeId.value = copy.id;
  void saveDocument(copy);
  return copy;
};

export const deleteDocument = (id: string): void => {
  const remaining = documents.value.filter((doc) => doc.id !== id);
  documents.value = remaining;
  void removeDocument(id);

  if (activeId.value !== id) return;
  const next = remaining[0];
  if (next) {
    activeId.value = next.id;
    preferences.value = { ...preferences.value, lastDocumentId: next.id };
    persistPreferences();
    void loadSnapshotsFor(next.id);
  } else {
    newDocument('markdown');
  }
};

export const setDocumentType = (type: DocType): void => {
  const current = activeDocument.value;
  if (!current || current.type === type) return;
  const dot = current.name.lastIndexOf('.');
  const base = dot > 0 ? current.name.slice(0, dot) : current.name;
  const name = `${base}${type === 'markdown' ? '.md' : '.html'}`;
  updateDocument(current.id, { type, name });
};

export const setPreference = <Key extends keyof EditorPreferences>(
  key: Key,
  value: EditorPreferences[Key],
): void => {
  preferences.value = { ...preferences.value, [key]: value };
  persistPreferences();
};

export const setModeForViewport = (mode: EditorPreferences['desktopMode'], isDesktop: boolean): void => {
  setPreference(isDesktop ? 'desktopMode' : 'mobileMode', mode);
};

export const loadSnapshotsFor = async (docId: string): Promise<void> => {
  snapshots.value = await loadSnapshots(docId);
};

export const snapshotCurrent = async (
  reason: Snapshot['reason'] = 'manual',
): Promise<void> => {
  const current = activeDocument.value;
  if (!current) return;
  await addSnapshot(current.id, current.content, current.type, reason);
  await loadSnapshotsFor(current.id);
};

export const restoreSnapshot = (snapshot: Snapshot): void => {
  updateContent(snapshot.content);
  void snapshotCurrent('auto');
};
