import type { DocType } from './types';

export interface OpenedFile {
  name: string;
  content: string;
}

const ACCEPTED = '.md,.markdown,.txt,.html,.htm,.mdown';

export const openFileDialog = (): Promise<OpenedFile | null> =>
  new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = ACCEPTED;
    input.style.display = 'none';

    let settled = false;
    const finish = (value: OpenedFile | null) => {
      if (settled) return;
      settled = true;
      input.remove();
      resolve(value);
    };

    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (!file) return finish(null);
      void file.text().then((content) => finish({ name: file.name, content }));
    });

    input.addEventListener('cancel', () => finish(null));
    document.body.append(input);
    input.click();
  });

export const readDroppedFile = async (file: File): Promise<OpenedFile> => ({
  name: file.name || 'dropped.md',
  content: await file.text(),
});

export const mimeForType = (type: DocType): string =>
  type === 'markdown' ? 'text/markdown;charset=utf-8' : 'text/html;charset=utf-8';

export const downloadText = (name: string, content: string, type: DocType): void => {
  const blob = new Blob([content], { type: mimeForType(type) });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const readClipboardText = async (): Promise<string | null> => {
  try {
    return await navigator.clipboard.readText();
  } catch {
    return null;
  }
};

export interface RichClipboard {
  text: string | null;
  html: string | null;
}

/**
 * Reads the clipboard with its HTML flavour when the browser allows it, and
 * falls back to plain text (Firefox and some permission states).
 */
export const readClipboardRich = async (): Promise<RichClipboard> => {
  try {
    if (navigator.clipboard.read) {
      const items = await navigator.clipboard.read();
      let html: string | null = null;
      let text: string | null = null;
      for (const item of items) {
        if (item.types.includes('text/html')) html = await (await item.getType('text/html')).text();
        if (item.types.includes('text/plain'))
          text = await (await item.getType('text/plain')).text();
      }
      if (html || text) return { text, html };
    }
  } catch {
    // Permission denied or unsupported: use the plain text path below.
  }
  return { text: await readClipboardText(), html: null };
};

export const writeClipboardText = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

/** Copies both rich HTML and a plain-text fallback so pasting into Notion/Docs/Gmail keeps formatting. */
export const writeClipboardRich = async (html: string, plain: string): Promise<boolean> => {
  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard.write) {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plain], { type: 'text/plain' }),
        }),
      ]);
      return true;
    }
  } catch {
    // fall through to plain text
  }
  return writeClipboardText(plain);
};

interface FileSystemWindow extends Window {
  showOpenFilePicker?: (options?: {
    types?: { description?: string; accept: Record<string, string[]> }[];
    multiple?: boolean;
  }) => Promise<FileSystemFileHandle[]>;
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: { description?: string; accept: Record<string, string[]> }[];
  }) => Promise<FileSystemFileHandle>;
}

export const supportsFileSystemAccess = (): boolean =>
  typeof window !== 'undefined' && 'showOpenFilePicker' in window;

const pickerTypes = [
  {
    description: 'Markdown and HTML',
    accept: {
      'text/markdown': ['.md', '.markdown'],
      'text/html': ['.html', '.htm'],
    },
  },
];

export const pickFileHandle = async (): Promise<FileSystemFileHandle | null> => {
  const fsWindow = window as FileSystemWindow;
  if (!fsWindow.showOpenFilePicker) return null;
  try {
    const [handle] = await fsWindow.showOpenFilePicker({ types: pickerTypes, multiple: false });
    return handle ?? null;
  } catch {
    return null;
  }
};

export const pickSaveHandle = async (
  suggestedName: string,
): Promise<FileSystemFileHandle | null> => {
  const fsWindow = window as FileSystemWindow;
  if (!fsWindow.showSaveFilePicker) return null;
  try {
    return await fsWindow.showSaveFilePicker({ suggestedName, types: pickerTypes });
  } catch {
    return null;
  }
};

export const writeFileHandle = async (
  handle: FileSystemFileHandle,
  content: string,
): Promise<boolean> => {
  try {
    const writable = await handle.createWritable();
    await writable.write(content);
    await writable.close();
    return true;
  } catch {
    return false;
  }
};
