interface MermaidApi {
  initialize: (config: Record<string, unknown>) => void;
  render: (id: string, text: string) => Promise<{ svg: string }>;
}
type MermaidTheme = 'default' | 'dark' | 'neutral';

let loader: Promise<MermaidApi> | null = null;
let appliedTheme: MermaidTheme | null = null;
let counter = 0;
// One render pass per preview root; overlapping passes queue instead of
// cancelling each other, which used to leave a block with no diagram.
const passes = new WeakMap<HTMLElement, Promise<boolean>>();

const themeFromDocument = (): MermaidTheme => {
  const theme = document.documentElement.dataset.theme;
  if (theme === 'dark') return 'dark';
  if (theme === 'light') return 'default';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'default';
};

const loadMermaid = async (): Promise<MermaidApi> => {
  loader ??= import('mermaid').then((module) => module.default);
  const mermaid = await loader;
  const theme = themeFromDocument();
  if (appliedTheme !== theme) {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      suppressErrorRendering: true,
      theme,
      fontFamily:
        "'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif",
    });
    appliedTheme = theme;
  }
  return mermaid;
};

const MERMAID_LANGUAGE = 'mermaid';

const mermaidBlocks = (root: HTMLElement): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>('.code-block code[class*="language-"]')).filter(
    (code) => {
      const language = Array.from(code.classList).find((name) => name.startsWith('language-'));
      return language?.slice('language-'.length).toLowerCase() === MERMAID_LANGUAGE;
    },
  );

const resetDiagrams = (root: HTMLElement): void => {
  root.querySelectorAll('.mermaid-diagram').forEach((element) => element.remove());
  root.querySelectorAll<HTMLElement>('.code-block[data-mermaid-error]').forEach((element) => {
    element.removeAttribute('data-mermaid-error');
  });
  mermaidBlocks(root).forEach((code) => {
    code.removeAttribute('hidden');
  });
};

/**
 * Renders a single Mermaid source string to sanitized inline SVG (`securityLevel: 'strict'`).
 * Shared by the Mermaid modal preview and the visual editor node view.
 */
export const renderMermaidSvg = async (
  source: string,
): Promise<{ svg: string } | { error: string }> => {
  const trimmed = source.trim();
  if (!trimmed) return { svg: '' };
  let mermaid: MermaidApi;
  try {
    mermaid = await loadMermaid();
  } catch {
    return { error: 'Diagram renderer unavailable offline. Reconnect once to cache it.' };
  }
  try {
    const { svg } = await mermaid.render(`sintaks-mermaid-${Date.now()}-${counter++}`, trimmed);
    return { svg };
  } catch (error) {
    const message =
      error instanceof Error ? error.message.split('\n')[0] : 'Could not render diagram';
    return { error: message ?? 'Could not render diagram' };
  }
};

/**
 * Renders every ```mermaid block in the preview into inline SVG. The fenced
 * source stays in the DOM (hidden) so the Copy button and round-trip still work.
 */
export const renderMermaidBlocks = (root: HTMLElement): Promise<boolean> => {
  const queued = (passes.get(root) ?? Promise.resolve(false))
    .catch(() => false)
    .then(() => renderPass(root));
  passes.set(root, queued);
  return queued;
};

const renderPass = async (root: HTMLElement): Promise<boolean> => {
  const blocks = mermaidBlocks(root);
  if (blocks.length === 0) return false;

  resetDiagrams(root);

  let mermaid: MermaidApi;
  try {
    mermaid = await loadMermaid();
  } catch {
    // The renderer is a large lazy chunk; offline first use cannot fetch it.
    blocks.forEach((code) => {
      code
        .closest('.code-block')
        ?.setAttribute(
          'data-mermaid-error',
          'Diagram renderer unavailable offline. Reconnect once to cache it.',
        );
    });
    return false;
  }

  for (const code of blocks) {
    const wrapper = code.closest('.code-block');
    const pre = wrapper?.querySelector('pre');
    if (!wrapper || !pre) continue;

    const source = code.textContent ?? '';
    if (!source.trim()) continue;

    try {
      const { svg } = await mermaid.render(`sintaks-mermaid-${Date.now()}-${counter++}`, source);

      let stale = pre.nextElementSibling;
      while (stale?.classList.contains('mermaid-diagram')) {
        const element = stale;
        stale = stale.nextElementSibling;
        element.remove();
      }

      const diagram = document.createElement('div');
      diagram.className = 'mermaid-diagram';
      diagram.innerHTML = svg;
      pre.setAttribute('hidden', '');
      pre.after(diagram);
    } catch (error) {
      const message =
        error instanceof Error ? error.message.split('\n')[0] : 'Could not render diagram';
      wrapper.setAttribute('data-mermaid-error', message ?? 'Could not render diagram');
    }
  }

  return true;
};
