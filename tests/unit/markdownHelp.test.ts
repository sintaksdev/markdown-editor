import { describe, expect, it } from 'vitest';
import { MARKDOWN_HELP, searchSnippets } from '../../src/lib/markdownHelp';

describe('markdown help', () => {
  it('covers every group with usable snippets', () => {
    expect(MARKDOWN_HELP.length).toBeGreaterThanOrEqual(5);
    const ids = new Set<string>();
    for (const group of MARKDOWN_HELP) {
      expect(group.items.length).toBeGreaterThan(0);
      for (const item of group.items) {
        expect(ids.has(item.id)).toBe(false);
        ids.add(item.id);
        expect(item.label.trim()).not.toBe('');
        expect(item.syntax.trim()).not.toBe('');
        expect(item.insert.trim()).not.toBe('');
      }
    }
  });

  it('keeps fenced snippets balanced so they cannot swallow the rest of a document', () => {
    const fenced = MARKDOWN_HELP.flatMap((group) => group.items).filter((item) =>
      item.insert.startsWith('```'),
    );
    expect(fenced.length).toBeGreaterThan(0);
    for (const item of fenced) {
      const fences = item.insert.match(/^```/gm) ?? [];
      expect(fences.length % 2).toBe(0);
    }
  });

  it('filters by label, syntax, and group title', () => {
    expect(searchSnippets('').length).toBe(MARKDOWN_HELP.length);
    expect(searchSnippets('table').flatMap((group) => group.items.map((item) => item.id))).toEqual([
      'table',
    ]);
    expect(
      searchSnippets('mermaid').flatMap((group) => group.items.map((item) => item.id)),
    ).toEqual(['mermaid']);
    expect(searchSnippets('Lists').flatMap((group) => group.items)).toHaveLength(3);
    expect(searchSnippets('nonexistent syntax')).toEqual([]);
  });
});
