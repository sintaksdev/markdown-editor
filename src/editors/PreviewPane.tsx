import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { renderMarkdown, configureHighlighter } from '../lib/markdown';
import { buildSandboxedHtml } from '../lib/htmlDocument';
import type { DocType } from '../lib/types';

interface Props {
  type: DocType;
  content: string;
  allowRemoteMedia?: boolean;
  previewWidth?: 'comfortable' | 'full';
  onLanguageChange?: (index: number, language: string) => void;
}

const useDebouncedValue = <Value,>(value: Value, delay: number): Value => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
};

export default function PreviewPane({
  type,
  content,
  allowRemoteMedia = false,
  previewWidth = 'comfortable',
  onLanguageChange,
}: Props) {
  const [highlighterReady, setHighlighterReady] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const debouncedContent = useDebouncedValue(content, 140);

  useEffect(() => {
    let cancelled = false;
    void import('../lib/highlight').then((module) => {
      if (cancelled) return;
      configureHighlighter(module.highlightCode);
      setHighlighterReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const html = useMemo(() => {
    // Re-render once the lazy highlighter registers itself.
    void highlighterReady;
    return type === 'markdown' ? renderMarkdown(debouncedContent) : '';
  }, [type, debouncedContent, highlighterReady]);

  const sandboxed = useMemo(
    () => (type === 'html' ? buildSandboxedHtml(debouncedContent, { allowRemoteMedia }) : ''),
    [type, debouncedContent, allowRemoteMedia],
  );

  // Diagrams and lazy-loading hints are applied to the rendered DOM after sanitizing.
  useEffect(() => {
    if (type !== 'markdown') return;
    const root = container.current;
    if (!root) return;

    root.querySelectorAll<HTMLImageElement>('.preview-prose img').forEach((image) => {
      image.loading = 'lazy';
      image.referrerPolicy = 'no-referrer';
    });

    // Horizontally scrollable code blocks need keyboard access too.
    root.querySelectorAll<HTMLElement>('.preview-prose pre').forEach((pre) => {
      pre.tabIndex = 0;
    });

    let cancelled = false;
    void (async () => {
      const [{ renderMathIn }, { renderMermaidBlocks }] = await Promise.all([
        import('../lib/math'),
        import('../lib/mermaid'),
      ]);
      if (cancelled) return;
      await renderMathIn(root, debouncedContent);
      if (cancelled) return;
      await renderMermaidBlocks(root);
    })();

    return () => {
      cancelled = true;
    };
  }, [type, html, debouncedContent]);

  // Mermaid bakes its theme into the SVG, so re-render when the theme changes.
  useEffect(() => {
    if (type !== 'markdown') return;
    const observer = new MutationObserver(() => {
      const root = container.current;
      if (!root) return;
      void import('../lib/mermaid').then(({ renderMermaidBlocks }) => {
        void renderMermaidBlocks(root);
      });
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, [type]);

  const handleClick = async (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;

    const languageButton = target?.closest<HTMLElement>('[data-code-language]');
    if (languageButton) {
      const index = Number(languageButton.dataset.codeLanguage ?? '-1');
      const current = languageButton.textContent === 'code' ? '' : (languageButton.textContent ?? '');
      const next = window.prompt('Code block language (empty for none)', current);
      if (next !== null && index >= 0) onLanguageChange?.(index, next.trim());
      return;
    }

    const button = target?.closest('[data-code-copy]');
    if (!button) return;
    const block = button.closest('.code-block');
    const code = block?.querySelector('code')?.textContent ?? '';
    try {
      await navigator.clipboard.writeText(code);
      button.textContent = 'Copied';
      setTimeout(() => {
        button.textContent = 'Copy';
      }, 1200);
    } catch {
      button.textContent = 'Copy failed';
    }
  };

  if (type === 'html') {
    return (
      <div class="preview-frame">
        <iframe
          title="HTML preview (sandboxed)"
          sandbox=""
          referrerpolicy="no-referrer"
          srcDoc={sandboxed}
        />
      </div>
    );
  }

  return (
    <div
      class={previewWidth === 'full' ? 'preview preview--full' : 'preview'}
      ref={container}
      onClick={(event) => void handleClick(event)}
    >
      <div
        class="preview-prose"
        // Rendered Markdown is sanitized with DOMPurify before it reaches the DOM.
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
