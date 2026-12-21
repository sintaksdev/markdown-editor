import { describe, expect, it } from 'vitest';
import {
  SHORTCUTS,
  findShortcut,
  formatShortcut,
  shortcutFromEvent,
} from '../../src/lib/shortcuts';

const press = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init);

/** Chords the major browsers use for their own UI, which the editor must never claim. */
const BROWSER_OWNED = [
  'mod+n',
  'mod+o',
  'mod+t',
  'mod+w',
  'mod+l',
  'mod+p',
  'mod+r',
  'mod+d',
  'mod+h',
  'mod+j',
  'mod+u',
  'mod+shift+n',
  'mod+shift+o',
  'mod+shift+t',
  'mod+shift+w',
  'mod+shift+e',
  'mod+shift+m',
  'mod+shift+i',
  'mod+shift+j',
  'mod+shift+c',
  'mod+shift+delete',
];

describe('shortcut registry', () => {
  it('does not claim a combo that browsers use for their own UI', () => {
    const claimed = SHORTCUTS.filter((shortcut) => shortcut.app !== false).flatMap(
      (shortcut) => shortcut.combos,
    );
    for (const combo of claimed) expect(BROWSER_OWNED).not.toContain(combo);
  });

  it('only replaces the two browser defaults every editor replaces', () => {
    const replaced = SHORTCUTS.filter((shortcut) => shortcut.app !== false)
      .flatMap((shortcut) => shortcut.combos)
      .filter(
        (combo) => combo.startsWith('mod+') && !combo.includes('alt') && !combo.includes('shift'),
      );
    expect(replaced.sort()).toEqual(['mod+f', 'mod+s']);
  });

  it('has unique combos', () => {
    const combos = SHORTCUTS.flatMap((shortcut) => shortcut.combos);
    expect(new Set(combos).size).toBe(combos.length);
  });

  it('matches Alt chords by physical key so Option on macOS still works', () => {
    // macOS Option+Shift+O produces the character "Ø" in event.key.
    const event = press({ key: 'Ø', code: 'KeyO', altKey: true, shiftKey: true });
    expect(shortcutFromEvent(event)).toBe('alt+shift+o');
    expect(findShortcut(event)?.id).toBe('open');
  });

  it('ignores browser chords and bare modifier presses', () => {
    expect(findShortcut(press({ key: 'o', code: 'KeyO', ctrlKey: true }))).toBeUndefined();
    expect(
      findShortcut(press({ key: 'N', code: 'KeyN', ctrlKey: true, shiftKey: true })),
    ).toBeUndefined();
    expect(shortcutFromEvent(press({ key: 'Control', ctrlKey: true }))).toBe('');
  });

  it('maps Ctrl or Cmd to the same mod chord', () => {
    expect(findShortcut(press({ key: 's', ctrlKey: true }))?.id).toBe('save');
    expect(findShortcut(press({ key: 's', metaKey: true }))?.id).toBe('save');
  });

  it('formats combos for Apple and other platforms', () => {
    expect(formatShortcut('alt+shift+o', true)).toBe('⌥⇧O');
    expect(formatShortcut('mod+s', true)).toBe('⌘S');
    expect(formatShortcut('alt+shift+o', false)).toBe('Alt+Shift+O');
    expect(formatShortcut('mod+s', false)).toBe('Ctrl+S');
  });
});
