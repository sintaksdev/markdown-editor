export type DocType = 'markdown' | 'html';

export type ViewMode = 'split' | 'source' | 'wysiwyg' | 'preview';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface DocumentRecord {
  id: string;
  name: string;
  type: DocType;
  content: string;
  originalContent?: string;
  updatedAt: number;
  createdAt: number;
}

export interface Snapshot {
  id: string;
  docId: string;
  content: string;
  type: DocType;
  createdAt: number;
  reason: 'auto' | 'pre-cleanup' | 'manual';
}

export interface EditorPreferences {
  desktopMode: ViewMode;
  mobileMode: ViewMode;
  theme: ThemePreference;
  fontSize: number;
  wordWrap: boolean;
  lineNumbers: boolean;
  fontFamily: 'sans' | 'mono';
  previewWidth: 'comfortable' | 'full';
  vimKeymap: boolean;
  lastDocumentId?: string;
}

export const DEFAULT_PREFERENCES: EditorPreferences = {
  desktopMode: 'split',
  mobileMode: 'source',
  theme: 'system',
  fontSize: 15,
  wordWrap: true,
  lineNumbers: true,
  fontFamily: 'sans',
  previewWidth: 'comfortable',
  vimKeymap: false,
};

export const createId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const createDocument = (
  type: DocType = 'markdown',
  content = '',
  name?: string,
): DocumentRecord => {
  const now = Date.now();
  return {
    id: createId(),
    name: name ?? (type === 'markdown' ? 'untitled.md' : 'untitled.html'),
    type,
    content,
    updatedAt: now,
    createdAt: now,
  };
};
