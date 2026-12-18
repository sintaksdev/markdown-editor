import MarkdownIt from 'markdown-it';
import taskLists from 'markdown-it-task-lists';
import DOMPurify from 'dompurify';

export type HighlightFn = (code: string, language?: string) => string;

const createRenderer = (highlight?: HighlightFn): MarkdownIt => {
  const instance = new MarkdownIt({
    html: true,
    linkify: true,
    breaks: false,
    typographer: false,
  });

  instance.use(taskLists, { enabled: true, label: true });

  if (highlight) {
    instance.options.highlight = (code, language) => {
      try {
        const value = highlight(code, language || undefined);
        const languageClass = language ? ` language-${instance.utils.escapeHtml(language)}` : '';
        return `<pre><code class="hljs${languageClass}">${value}</code></pre>`;
      } catch {
        return '';
      }
    };
  }

  return instance;
};

const plainRenderer = createRenderer();
let highlightedRenderer: MarkdownIt | null = null;

/** Registers the (lazy-loaded) syntax highlighter for all later renders. */
export const configureHighlighter = (highlight: HighlightFn): void => {
  highlightedRenderer = createRenderer(highlight);
};

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.nodeName === 'A' && node.getAttribute('href')) {
    const href = node.getAttribute('href') ?? '';
    if (/^https?:/i.test(href)) {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }
  }
});

const SANITIZE_CONFIG = {
  ADD_ATTR: ['target', 'rel', 'disabled', 'checked', 'align', 'colspan', 'rowspan'],
  FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'meta', 'link'],
  FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick'],
};

const CODE_BLOCK = /<pre><code class="([^"]*)">([\s\S]*?)<\/code><\/pre>/g;

const decorateCodeBlocks = (html: string): string =>
  html.replace(CODE_BLOCK, (_match, className: string, code: string) => {
    const language = /language-([\w+#-]+)/.exec(className)?.[1] ?? '';
    const label = language || 'code';
    return [
      '<div class="code-block">',
      '<div class="code-block__head">',
      `<span>${label}</span>`,
      '<button type="button" class="code-block__copy" data-code-copy>Copy</button>',
      '</div>',
      `<pre><code class="${className}">${code}</code></pre>`,
      '</div>',
    ].join('');
  });

/** Renders Markdown to sanitized HTML, with code-block chrome added afterwards. */
export const renderMarkdown = (content: string): string => {
  const renderer = highlightedRenderer ?? plainRenderer;
  const rendered = renderer.render(content);
  const sanitized = DOMPurify.sanitize(rendered, SANITIZE_CONFIG);
  return decorateCodeBlocks(sanitized);
};

/** Markdown to standalone HTML with the preview stylesheet inlined. */
export const markdownToStandaloneHtml = (
  content: string,
  title: string,
  css: string,
): string => {
  const body = renderMarkdown(content);
  const safeTitle = title.replace(/[<>&]/g, (char) =>
    char === '<' ? '&lt;' : char === '>' ? '&gt;' : '&amp;',
  );
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safeTitle}</title>
<style>
${css}
</style>
</head>
<body>
<main class="preview-prose">
${body}
</main>
</body>
</html>`;
};
