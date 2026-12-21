import { beforeEach, describe, expect, it } from 'vitest';
import {
  copyDocumentAs,
  htmlToPlainText,
  markdownToPlainText,
} from '../../src/lib/clipboard';
import type { DocumentRecord } from '../../src/lib/types';

const written: string[] = [];

beforeEach(() => {
  written.length = 0;
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: async (text: string) => {
        written.push(text);
      },
    },
  });
});

const doc = (type: 'markdown' | 'html', content: string): DocumentRecord => ({
  id: 'doc-1',
  name: type === 'markdown' ? 'a.md' : 'a.html',
  type,
  content,
  createdAt: 0,
  updatedAt: 0,
});

describe('htmlToPlainText', () => {
  it('keeps block boundaries as newlines', () => {
    expect(htmlToPlainText('<h1>Title</h1><p>One</p><p>Two</p>')).toBe('Title\nOne\nTwo');
  });

  it('keeps list items on separate lines', () => {
    expect(htmlToPlainText('<ul><li>a</li><li>b</li></ul>')).toBe('a\nb');
  });

  it('strips tags but keeps the text', () => {
    expect(htmlToPlainText('<p>Hello <strong>world</strong></p>')).toBe('Hello world');
  });

  it('collapses excess blank lines to a paragraph break', () => {
    expect(htmlToPlainText('<p>a</p>\n\n\n<p>b</p>')).toBe('a\n\nb');
  });
});

describe('markdownToPlainText', () => {
  it('removes markdown syntax', () => {
    const text = markdownToPlainText('# Title\n\nSome **bold** and `code`.');
    expect(text).toContain('Title');
    expect(text).toContain('Some bold and code.');
    expect(text).not.toContain('**');
  });

  it('does not leak code block chrome', () => {
    const text = markdownToPlainText('```ts\nconst a = 1;\n```');
    expect(text).toBe('const a = 1;');
    expect(text).not.toContain('Copy');
  });
});

describe('copyDocumentAs', () => {
  it('copies markdown documents as-is', async () => {
    const ok = await copyDocumentAs(doc('markdown', '# Title'), 'markdown');
    expect(ok).toBe(true);
    expect(written[0]).toBe('# Title');
  });

  it('copies plain text without markup', async () => {
    await copyDocumentAs(doc('markdown', '# Title\n\n**bold**'), 'plain');
    expect(written[0]).toBe('Title\n\nbold');
  });

  it('copies rich html as html plus a plain fallback', async () => {
    const ok = await copyDocumentAs(doc('markdown', '# Title\n\nText'), 'rich');
    expect(ok).toBe(true);
    // jsdom has no ClipboardItem, so the helper falls back to text/plain.
    expect(written[0]).toBe('Title\n\nText');
  });

  it('copies html documents as plain text', async () => {
    await copyDocumentAs(doc('html', '<h1>Title</h1><p>Body</p>'), 'plain');
    expect(written[0]).toBe('Title\nBody');
  });
});
