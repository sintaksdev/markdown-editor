import type renderMathInElement from 'katex/contrib/auto-render';

type RenderOptions = NonNullable<Parameters<typeof renderMathInElement>[1]>;

let loader: Promise<typeof renderMathInElement> | null = null;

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
