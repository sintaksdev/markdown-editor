import type renderMathInElement from 'katex/contrib/auto-render';
import type katexApi from 'katex';

type RenderOptions = NonNullable<Parameters<typeof renderMathInElement>[1]>;

let loader: Promise<typeof renderMathInElement> | null = null;
let katexLoader: Promise<typeof katexApi> | null = null;

/** Cheap guard so the KaTeX chunk is never fetched for documents without math. */
export const looksLikeMath = (content: string): boolean =>
  /\$[^$\n]+\$|\$\$[\s\S]+?\$\$|\\\(|\\\[|\\begin\{/.test(content);

const loadRenderer = async (): Promise<typeof renderMathInElement> => {
  loader ??= Promise.all([
    import('katex/contrib/auto-render'),
    import('katex/dist/katex.min.css'),
  ]).then(([module]) => module.default);
  return loader;
};

const loadKatex = async () => {
  katexLoader ??= Promise.all([
    import('katex'),
    import('katex/dist/katex.min.css'),
  ]).then(([module]) => module.default);
  return katexLoader;
};

/**
 * Renders a single KaTeX expression to HTML for modals and visual editor previews.
 * Uses `throwOnError: true` so syntax problems can be shown directly to the user.
 */
export const renderMathHtml = async (
  latex: string,
  displayMode: boolean,
): Promise<{ html: string } | { error: string }> => {
  const source = latex.trim();
  if (!source) return { html: '' };
  try {
    const katex = await loadKatex();
    const html = katex.renderToString(source, {
      displayMode,
      throwOnError: true,
      strict: false,
    });
    return { html };
  } catch (error) {
    const message =
      error instanceof Error ? error.message.split('\n')[0] : 'Could not render math expression';
    return { error: message ?? 'Could not render math expression' };
  }
};

/**
 * Renders `$...$`, `$$...$$`, `\(...\)` and `\[...\]` in the preview with KaTeX.
 * Code blocks and inline code are skipped by the renderer's ignored tags, and
 * malformed input degrades to its literal text instead of throwing.
 */
export const renderMathIn = async (root: HTMLElement, content: string): Promise<boolean> => {
  if (!looksLikeMath(content)) return false;

  let render: typeof renderMathInElement;
  try {
    render = await loadRenderer();
  } catch {
    return false;
  }

  const options: RenderOptions = {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '\\[', right: '\\]', display: true },
      { left: '$', right: '$', display: false },
      { left: '\\(', right: '\\)', display: false },
    ],
    throwOnError: false,
    strict: false,
    ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option'],
    ignoredClasses: ['katex', 'mermaid-diagram'],
  };

  try {
    render(root, options);
    return true;
  } catch {
    return false;
  }
};
