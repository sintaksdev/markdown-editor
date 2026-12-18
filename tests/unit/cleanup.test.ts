import { describe, expect, it } from 'vitest';
import preambleFixture from '../fixtures/ai-preamble.md?raw';
import { stripAiPreamble } from '../../src/lib/cleanup/preamble';
import { unwrapOuterCodeFence } from '../../src/lib/cleanup/fences';
import { normalizeHeadings } from '../../src/lib/cleanup/headings';
import { fixListIndentation } from '../../src/lib/cleanup/lists';
import { cleanHtmlPreamble } from '../../src/lib/cleanup/html';
import { runCleanup } from '../../src/lib/cleanup';

describe('stripAiPreamble', () => {
  it('removes openers and closers from a real AI response', () => {
    const cleaned = stripAiPreamble(preambleFixture);
    expect(cleaned.startsWith('# Release notes')).toBe(true);
    expect(cleaned).not.toContain('Sure!');
    expect(cleaned).not.toContain('Let me know');
  });

  it('removes "Here is" openers only', () => {
    expect(stripAiPreamble("Here's the document:\n\n# Title")).toBe('# Title');
  });

  it('keeps content that merely starts with a heading', () => {
    const content = '# Title\n\nBody';
    expect(stripAiPreamble(content)).toBe(content);
  });

  it('does not strip a first line that is real content', () => {
    const content = 'Release notes for version 2.\n\nMore text.';
    expect(stripAiPreamble(content)).toBe(content);
  });

  it('removes multiple trailing closer lines', () => {
    const content = '# Title\n\nBody\n\nHope this helps!\nLet me know if you need more.';
    expect(stripAiPreamble(content)).toBe('# Title\n\nBody');
  });
});

describe('unwrapOuterCodeFence', () => {
  it('unwraps a whole markdown response', () => {
    const wrapped = '```markdown\n# Title\n\nBody\n```';
    const result = unwrapOuterCodeFence(wrapped);
    expect(result.unwrapped).toBe(true);
    expect(result.content).toBe('# Title\n\nBody');
  });

  it('unwraps an unlabelled fence', () => {
    expect(unwrapOuterCodeFence('```\n# Title\n```').content).toBe('# Title');
  });

  it('leaves a code-only response alone', () => {
    const code = '```ts\nconst a = 1;\n```';
    const result = unwrapOuterCodeFence(code);
    expect(result.unwrapped).toBe(false);
    expect(result.content).toBe(code);
  });

  it('handles four-backtick wrappers', () => {
    const wrapped = '````md\n```ts\nconst a = 1;\n```\n````';
    const result = unwrapOuterCodeFence(wrapped);
    expect(result.unwrapped).toBe(true);
    expect(result.content).toContain('```ts');
  });

  it('ignores trailing prose after the fence', () => {
    const text = '```markdown\n# Title\n```\n\nLet me know!';
    expect(unwrapOuterCodeFence(text).unwrapped).toBe(false);
  });
});

describe('normalizeHeadings', () => {
  it('fixes missing spaces after hashes', () => {
    expect(normalizeHeadings('##Title\n###Sub')).toBe('# Title\n## Sub');
  });

  it('shifts an H3 start to H1', () => {
    const content = '### Title\n\n### Section\n\n#### Detail';
    expect(normalizeHeadings(content)).toBe('# Title\n\n# Section\n\n## Detail');
  });

  it('keeps H1 documents unchanged', () => {
    const content = '# Title\n\n## Section';
    expect(normalizeHeadings(content)).toBe(content);
  });

  it('does not touch headings inside fences', () => {
    const content = '```\n### code comment\n```';
    expect(normalizeHeadings(content)).toBe(content);
  });

  it('promotes an H6-only document to H1', () => {
    const content = '###### Deep';
    expect(normalizeHeadings(content)).toBe('# Deep');
  });
});

describe('fixListIndentation', () => {
  it('normalizes four-space nesting to two spaces', () => {
    const content = '- one\n    - two\n        - three';
    expect(fixListIndentation(content)).toBe('- one\n  - two\n    - three');
  });

  it('converts tabs to two-space nesting', () => {
    expect(fixListIndentation('- one\n\t- two')).toBe('- one\n  - two');
  });

  it('renumbers ordered lists', () => {
    expect(fixListIndentation('1. one\n5. two\n9. three')).toBe('1. one\n2. two\n3. three');
  });

  it('keeps the original starting number', () => {
    expect(fixListIndentation('3. three\n9. four')).toBe('3. three\n4. four');
  });

  it('restarts numbering after a non-list line', () => {
    const content = '1. one\n2. two\n\nParagraph\n\n7. seven';
    expect(fixListIndentation(content)).toBe('1. one\n2. two\n\nParagraph\n\n7. seven');
  });

  it('does not touch fenced code', () => {
    const content = '```\n1. keep\n5. keep\n```';
    expect(fixListIndentation(content)).toBe(content);
  });
});

describe('cleanHtmlPreamble', () => {
  it('extracts a fenced html document', () => {
    const fenced = '```html\n<!doctype html><html><body><p>hi</p></body></html>\n```';
    expect(cleanHtmlPreamble(fenced)).toBe('<!doctype html><html><body><p>hi</p></body></html>');
  });

  it('drops chat prose before the document', () => {
    const content = 'Sure, here is the page:\n\n<!doctype html><html><body></body></html>';
    expect(cleanHtmlPreamble(content).startsWith('<!doctype html>')).toBe(true);
  });

  it('keeps fragments untouched', () => {
    expect(cleanHtmlPreamble('<p>fragment</p>')).toBe('<p>fragment</p>');
  });
});

describe('runCleanup', () => {
  it('runs markdown steps in order', () => {
    const messy = '```markdown\nSure! Here you go:\n\n### Title\n\n- one\n    - two\n```';
    const cleaned = runCleanup(messy, 'markdown');
    expect(cleaned.startsWith('# Title')).toBe(true);
    expect(cleaned).toContain('  - two');
  });

  it('only applies html steps to html documents', () => {
    const html = 'Here is the page:\n<!doctype html><html><body><p>x</p></body></html>';
    const cleaned = runCleanup(html, 'html');
    expect(cleaned.startsWith('<!doctype html>')).toBe(true);
  });

  it('is idempotent', () => {
    const messy = 'Sure! Here you go:\n\n### Title\n\n- one\n    - two';
    const once = runCleanup(messy, 'markdown');
    const twice = runCleanup(once, 'markdown');
    expect(twice).toBe(once);
  });

  it('can run a single selected step', () => {
    const messy = 'Sure! Here you go:\n\n### Title';
    expect(runCleanup(messy, 'markdown', ['headings'])).toContain('Sure!');
  });
});
