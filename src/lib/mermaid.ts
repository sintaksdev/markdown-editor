interface MermaidApi {
  initialize: (config: Record<string, unknown>) => void;
  render: (id: string, text: string) => Promise<{ svg: string }>;
}
type MermaidTheme = 'default' | 'dark' | 'neutral';

let loader: Promise<MermaidApi> | null = null;
let appliedTheme: MermaidTheme | null = null;
let counter = 0;
let generation = 0;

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
      fontFamily: "'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif",
    });
    appliedTheme = theme;
  }
  return mermaid;
};

const resetDiagrams = (root: HTMLElement): void => {
  root.querySelectorAll('.mermaid-diagram').forEach((element) => element.remove());
  root.querySelectorAll<HTMLElement>('.code-block[data-mermaid-error]').forEach((element) => {
    element.removeAttribute('data-mermaid-error');
  });
  root.querySelectorAll<HTMLElement>('.code-block code.language-mermaid').forEach((code) => {
    code.removeAttribute('hidden');
  });
};

/**
 * Renders every ```mermaid block in the preview into inline SVG. The fenced
 * source stays in the DOM (hidden) so the Copy button and round-trip still work.
 */
export const renderMermaidBlocks = async (root: HTMLElement): Promise<boolean> => {
  const blocks = Array.from(
    root.querySelectorAll<HTMLElement>('.code-block code.language-mermaid'),
  );
  if (blocks.length === 0) return false;

  // Overlapping calls (debounced preview updates) must not insert twice.
  const currentGeneration = ++generation;
  resetDiagrams(root);

  let mermaid: MermaidApi;
  try {
    mermaid = await loadMermaid();
  } catch {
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
      if (currentGeneration !== generation) return true;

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
      const message = error instanceof Error ? error.message.split('\n')[0] : 'Could not render diagram';
      wrapper.setAttribute('data-mermaid-error', message ?? 'Could not render diagram');
    }
  }

  return true;
};
