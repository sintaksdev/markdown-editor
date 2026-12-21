import { describe, expect, it } from 'vitest';
import { renderMarkdown, renderMarkdownRaw } from '../../src/lib/markdown';
import { setFenceLanguage } from '../../src/lib/fences';
import { markdownOutline } from '../../src/lib/outline';
import { computeStats } from '../../src/lib/stats';
import { computeLineDiff, diffHunks, revertHunk } from '../../src/lib/diff';

describe('renderMarkdown', () => {
  it('renders GFM tables', () => {
    const html = renderMarkdown('| a | b |\n| - | - |\n| 1 | 2 |');
    expect(html).toContain('<table>');
    expect(html).toContain('<th>a</th>');
  });

  it('renders task list checkboxes', () => {
    const html = renderMarkdown('- [x] done\n- [ ] todo');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('checked');
  });

  it('decorates fenced code blocks with a copy button and language label', () => {
    const html = renderMarkdown('```ts\nconst a = 1;\n```');
    expect(html).toContain('class="code-block"');
    expect(html).toContain('data-code-copy');
    expect(html).toContain('data-code-language="0"');
    expect(html).toContain('>ts</button>');
  });

  it('numbers code blocks for language editing', () => {
    const html = renderMarkdown('```ts\na\n```\n\n```py\nb\n```');
    expect(html).toContain('data-code-language="0"');
    expect(html).toContain('data-code-language="1"');
  });

  it('renders raw markdown html without code-block chrome', () => {
    const html = renderMarkdownRaw('```ts\nconst a = 1;\n```');
    expect(html).toContain('<pre><code');
    expect(html).not.toContain('code-block');
  });

  it('escapes raw HTML inside code fences', () => {
    const html = renderMarkdown('```html\n<script>alert(1)</script>\n```');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('strips scripts from inline HTML', () => {
    const html = renderMarkdown('Hello <script>alert(1)</script> world');
    expect(html).not.toContain('<script');
  });

  it('strips event handler attributes', () => {
    const html = renderMarkdown('<img src="x" onerror="alert(1)">');
    expect(html).not.toContain('onerror');
  });

  it('never renders javascript: links as anchors', () => {
    const html = renderMarkdown('[click](javascript:alert(1))');
    expect(html).not.toContain('<a ');
    expect(html).not.toContain('href="javascript:');
  });

  it('renders images with src and alt intact', () => {
    const html = renderMarkdown('![a chart](https://example.com/chart.png)');
    expect(html).toContain('<img src="https://example.com/chart.png" alt="a chart">');
  });

  it('renders data-url images', () => {
    const html = renderMarkdown('![x](data:image/png;base64,AAAA)');
    expect(html).toContain('src="data:image/png;base64,AAAA"');
  });

  it('keeps video and audio elements', () => {
    const html = renderMarkdown('<video controls src="https://example.com/a.mp4"></video>');
    expect(html).toContain('<video');
    expect(html).toContain('src="https://example.com/a.mp4"');
    expect(html).toContain('controls');
  });

  it('keeps mermaid fences as a code block for the renderer', () => {
    const html = renderMarkdown('```mermaid\ngraph TD; A-->B;\n```');
    expect(html).toContain('language-mermaid');
    expect(html).toContain('data-code-copy');
  });

  it('adds noopener to external links', () => {
    const html = renderMarkdown('[site](https://sintaks.dev)');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('target="_blank"');
  });
});

describe('setFenceLanguage', () => {
  const doc = '# T\n\n```ts\nconst a = 1;\n```\n\n```py\nprint(1)\n```\n';

  it('retags the first fence', () => {
    expect(setFenceLanguage(doc, 0, 'javascript')).toContain('```javascript\nconst a = 1;');
  });

  it('retags the second fence', () => {
    const next = setFenceLanguage(doc, 1, 'ruby');
    expect(next).toContain('```ts\nconst a = 1;');
    expect(next).toContain('```ruby\nprint(1)');
  });

  it('removes a language when given an empty string', () => {
    expect(setFenceLanguage(doc, 0, '')).toContain('```\nconst a = 1;');
  });

  it('preserves fence indentation and the rest of the document', () => {
    const indented = '- item\n\n  ```ts\n  code\n  ```\n';
    expect(setFenceLanguage(indented, 0, 'go')).toBe('- item\n\n  ```go\n  code\n  ```\n');
  });

  it('ignores an out-of-range index', () => {
    expect(setFenceLanguage(doc, 9, 'ts')).toBe(doc);
  });

  it('handles tilde fences', () => {
    expect(setFenceLanguage('~~~ts\na\n~~~', 0, 'go')).toBe('~~~go\na\n~~~');
  });
});

describe('markdownOutline', () => {
  it('collects headings with line numbers', () => {
    const outline = markdownOutline('# One\n\ntext\n\n## Two\n\n### Three');
    expect(outline).toEqual([
      { level: 1, text: 'One', line: 1 },
      { level: 2, text: 'Two', line: 5 },
      { level: 3, text: 'Three', line: 7 },
    ]);
  });

  it('ignores headings inside fenced code', () => {
    const outline = markdownOutline('# Real\n\n```\n# Not a heading\n```');
    expect(outline).toHaveLength(1);
  });

  it('strips inline markdown from heading text', () => {
    expect(markdownOutline('## **Bold** and `code`')[0]?.text).toBe('Bold and code');
  });
});

describe('computeStats', () => {
  it('counts words, characters and tokens', () => {
    const stats = computeStats('Hello world\nSecond line');
    expect(stats.words).toBe(4);
    expect(stats.characters).toBe(23);
    expect(stats.lines).toBe(2);
    expect(stats.estimatedTokens).toBe(6);
  });

  it('handles empty documents', () => {
    const stats = computeStats('');
    expect(stats.words).toBe(0);
    expect(stats.readingMinutes).toBe(0);
    expect(stats.estimatedTokens).toBe(0);
  });
});

describe('diff helpers', () => {
  it('reports unchanged documents', () => {
    expect(computeLineDiff('a', 'a').unchanged).toBe(true);
  });

  it('counts added and removed lines', () => {
    const diff = computeLineDiff('a\nb\n', 'a\nc\n');
    expect(diff.added).toBe(1);
    expect(diff.removed).toBe(1);
  });

  it('groups changes into hunks', () => {
    const hunks = diffHunks('a\nb\n', 'a\nc\n');
    expect(hunks).toHaveLength(1);
    expect(hunks[0]?.removed).toContain('b');
    expect(hunks[0]?.added).toContain('c');
  });

  it('reverts a single hunk and keeps other changes', () => {
    const original = 'one\ntwo\nthree\n';
    const current = 'ONE\ntwo\nTHREE\n';
    const revertedFirst = revertHunk(original, current, 0);
    expect(revertedFirst).toContain('one');
    expect(revertedFirst).toContain('THREE');

    const revertedSecond = revertHunk(original, current, 1);
    expect(revertedSecond).toContain('ONE');
    expect(revertedSecond).toContain('three');
  });

  it('reverts pure additions', () => {
    const original = 'a\n';
    const current = 'a\nb\n';
    expect(revertHunk(original, current, 0)).toBe('a\n');
  });
});
