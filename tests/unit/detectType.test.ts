import { describe, expect, it } from 'vitest';
import { detectType } from '../../src/lib/detectType';

describe('detectType', () => {
  it('detects markdown headings', () => {
    expect(detectType('# Title\n\nSome text.')).toBe('markdown');
  });

  it('detects full HTML documents', () => {
    expect(detectType('<!doctype html><html><body><p>hi</p></body></html>')).toBe('html');
    expect(detectType('<html lang="en"><head></head><body></body></html>')).toBe('html');
  });

  it('detects HTML fragments by tag density', () => {
    expect(detectType('<div class="card"><h2>Hello</h2><p>World</p></div>')).toBe('html');
  });

  it('keeps markdown with inline HTML as markdown', () => {
    expect(detectType('# Title\n\nUse <span>inline</span> tags sparingly.')).toBe('markdown');
  });

  it('detects markdown tables, fences, lists and links', () => {
    expect(detectType('| a | b |\n| - | - |\n| 1 | 2 |')).toBe('markdown');
    expect(detectType('```ts\nconst a = 1;\n```')).toBe('markdown');
    expect(detectType('- one\n- two')).toBe('markdown');
    expect(detectType('See [docs](https://sintaks.dev/docs).')).toBe('markdown');
  });

  it('defaults to markdown for plain prose', () => {
    expect(detectType('Just a sentence with no structure.')).toBe('markdown');
  });

  it('handles empty input', () => {
    expect(detectType('   ')).toBe('markdown');
  });
});
