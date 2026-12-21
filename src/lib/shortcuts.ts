export type ShortcutGroup = 'Document' | 'Edit' | 'Help';

export interface Shortcut {
  id: string;
  label: string;
  /** Normalised combos, e.g. `mod+shift+o`. */
  combos: string[];
  group: ShortcutGroup;
  /** Shortcuts that must keep working while a text field has focus. */
  allowInInputs?: boolean;
  /** Shown under the label in the shortcut sheet. */
  note?: string;
  /**
   * Whether the app shell handles this key. Formatting is handled by the
   * editors themselves, so the shell must not prevent their default.
   */
  app?: boolean;
}

/**
 * Editor shortcuts, chosen so the browser keeps its own keys.
 *
 * Browsers own Ctrl/Cmd plus N, O, T, W, L, P and R, and also many
 * Ctrl/Cmd+Shift chords (Chrome: Shift+N incognito, Shift+O bookmarks; Firefox:
 * Shift+E, Shift+M, Shift+O developer and library tools). App actions therefore
 * use Alt/Option+Shift plus a letter, matched by physical key so Option on macOS
 * and non-US layouts still work. Only Ctrl/Cmd+S and Ctrl/Cmd+F replace a
 * browser default, as every editor does, and find is released again whenever
 * the source pane is closed.
 */
export const SHORTCUTS: Shortcut[] = [
  {
    id: 'save',
    label: 'Save a copy of the document',
    combos: ['mod+s'],
    group: 'Document',
    allowInInputs: true,
    note: 'Replaces the browser Save page dialog while the editor is open.',
  },
  {
    id: 'open',
    label: 'Open a file',
    combos: ['alt+shift+o'],
    group: 'Document',
    allowInInputs: true,
    note: 'Ctrl/Cmd+O stays with the browser.',
  },
  {
    id: 'new',
    label: 'New document',
    combos: ['alt+shift+n'],
    group: 'Document',
    allowInInputs: true,
    note: 'Ctrl/Cmd+N stays with the browser.',
  },
  {
    id: 'export',
    label: 'Open the Export menu',
    combos: ['alt+shift+e'],
    group: 'Document',
    allowInInputs: true,
  },
  {
    id: 'find',
    label: 'Find and replace in Source',
    combos: ['mod+f'],
    group: 'Edit',
    note: 'Only while Source is open; otherwise the browser find is left alone.',
  },
  {
    id: 'bold',
    app: false,
    label: 'Bold',
    combos: ['mod+b'],
    group: 'Edit',
    note: 'Handled inside the editors, so it never fires from a text field.',
  },
  {
    id: 'italic',
    app: false,
    label: 'Italic',
    combos: ['mod+i'],
    group: 'Edit',
  },
  {
    id: 'link',
    app: false,
    label: 'Insert or edit a link',
    combos: ['mod+k'],
    group: 'Edit',
  },
  {
    id: 'strike',
    app: false,
    label: 'Strikethrough',
    combos: ['mod+shift+x'],
    group: 'Edit',
  },
  {
    id: 'markdown-help',
    label: 'Markdown syntax help',
    combos: ['alt+shift+m'],
    group: 'Help',
    allowInInputs: true,
  },
  {
    id: 'shortcuts',
    label: 'Keyboard shortcuts',
    combos: ['alt+shift+k'],
    group: 'Help',
    allowInInputs: true,
  },
];

const isApple = (): boolean =>
  typeof navigator !== 'undefined' &&
  /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);

const keyFromCode = (code: string): string => {
  if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase();
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  return code === 'Slash' ? '/' : '';
};

export const shortcutFromEvent = (event: KeyboardEvent): string => {
  // Option on macOS and AltGr layouts change event.key, so Alt combos use the
  // physical key instead.
  const key = event.altKey ? keyFromCode(event.code) : event.key.toLowerCase();
  if (!key || ['meta', 'control', 'shift', 'alt', 'os'].includes(key)) return '';
  const parts: string[] = [];
  if (event.metaKey || event.ctrlKey) parts.push('mod');
  if (event.altKey) parts.push('alt');
  if (event.shiftKey) parts.push('shift');
  parts.push(key);
  return parts.join('+');
};

/** `mod+shift+o` renders as `⌘⇧O` on Apple platforms and `Ctrl+Shift+O` elsewhere. */
export const formatShortcut = (combo: string, apple = isApple()): string => {
  const parts = combo.split('+');
  const key = parts[parts.length - 1] ?? '';
  const label = key.length === 1 ? key.toUpperCase() : key === '/' ? '/' : key;
  if (apple) {
    const modifiers = parts
      .slice(0, -1)
      .map((part) => (part === 'mod' ? '⌘' : part === 'shift' ? '⇧' : part === 'alt' ? '⌥' : part))
      .join('');
    return `${modifiers}${label}`;
  }
  const modifiers = parts
    .slice(0, -1)
    .map((part) =>
      part === 'mod' ? 'Ctrl' : part === 'shift' ? 'Shift' : part === 'alt' ? 'Alt' : part,
    );
  return [...modifiers, label].join('+');
};

export const findShortcut = (event: KeyboardEvent): Shortcut | undefined => {
  const combo = shortcutFromEvent(event);
  if (!combo) return undefined;
  return SHORTCUTS.find((shortcut) => shortcut.combos.includes(combo));
};

export const shortcutsByGroup = (): { group: ShortcutGroup; items: Shortcut[] }[] =>
  (['Document', 'Edit', 'Help'] as ShortcutGroup[])
    .map((group) => ({ group, items: SHORTCUTS.filter((shortcut) => shortcut.group === group) }))
    .filter((section) => section.items.length > 0);
