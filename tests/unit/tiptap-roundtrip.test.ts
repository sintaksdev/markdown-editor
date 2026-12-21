import { afterEach, describe, expect, it } from 'vitest';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { TableKit } from '@tiptap/extension-table';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import { Markdown } from 'tiptap-markdown';
import { MarkdownImage, MediaBlock } from '../../src/editors/extensions/mediaNodes';

import fixture from '../fixtures/ai-roundtrip.md?raw';

let editor: Editor | null = null;

const createEditor = (content: string): Editor => {
  const element = document.createElement('div');
  document.body.append(element);
  return new Editor({
    element,
    content,
    extensions: [
      StarterKit,
      TableKit,
      TaskList,
      TaskItem.configure({ nested: true }),
      MarkdownImage,
      MediaBlock,
      Markdown.configure({ html: true, tightLists: true, linkify: true, bulletListMarker: '-' }),
    ],
  });
};

const roundTrip = (markdown: string): string => {
  editor = createEditor(markdown);
  const storage = editor.storage as unknown as { markdown: { getMarkdown: () => string } };
  return storage.markdown.getMarkdown();
};

afterEach(() => {
  editor?.destroy();
  editor = null;
  document.body.innerHTML = '';
});

/**
 * Spike A gate: Markdown -> ProseMirror -> Markdown must not silently drop
 * GFM tables, task lists, fenced code (with language) or nested lists.
 */
describe('Tiptap markdown round-trip', () => {
  it('preserves GFM tables', () => {
    const output = roundTrip(fixture);
    expect(output).toContain('| Model |');
    expect(output).toContain('gpt-4o');
    expect(output).toContain('claude');
    expect(output).toContain('---');
  });

  it('preserves task list state', () => {
    const output = roundTrip(fixture);
    expect(output).toContain('- [x] Task lists survive');
    expect(output).toContain('- [ ] Nested items too');
  });

  it('preserves fenced code blocks and language tags', () => {
    const output = roundTrip(fixture);
    expect(output).toContain('```ts');
    expect(output).toContain('const answer: number = 42;');
    expect(output).toContain('```html');
    expect(output).toContain('<div class="card">Hello</div>');
  });

  it('preserves nested list depth', () => {
    const output = roundTrip(fixture);
    expect(output).toMatch(/\n\s{2,}- second level/);
    expect(output).toMatch(/\n\s{4,}- third level/);
  });

  it('preserves blockquotes, ordered lists and inline formatting', () => {
    const output = roundTrip(fixture);
    expect(output).toContain('> A blockquote');
    expect(output).toContain('1. Ordered');
    expect(output).toContain('**bold**');
    expect(output).toContain('*italic*');
    expect(output).toContain('`inline code`');
    expect(output).toContain('[link](https://sintaks.dev)');
  });

  it('preserves markdown images', () => {
    const output = roundTrip('![chart](https://example.com/chart.png)');
    expect(output).toContain('![chart](https://example.com/chart.png)');
  });

  it('preserves video and audio blocks as raw HTML', () => {
    const output = roundTrip(
      '<video controls src="https://example.com/a.mp4"></video>\n\n<audio controls src="https://example.com/a.mp3"></audio>',
    );
    expect(output).toContain('<video');
    expect(output).toContain('a.mp4');
    expect(output).toContain('<audio');
    expect(output).toContain('a.mp3');
  });

  it('does not silently delete content on a second round-trip', () => {
    const once = roundTrip(fixture);
    const twice = roundTrip(once);
    expect(twice.length).toBeGreaterThan(fixture.length * 0.6);
    expect(twice).toContain('gpt-4o');
    expect(twice).toContain('third level');
    expect(twice).toContain('const answer: number = 42;');
  });
});
