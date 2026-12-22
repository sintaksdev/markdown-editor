import { Node, mergeAttributes } from '@tiptap/core';
import { renderMathHtml } from '../../lib/math';
import { renderMermaidSvg } from '../../lib/mermaid';

interface MarkdownSerializeState {
  write: (text: string) => void;
  closeBlock: (node: unknown) => void;
}

interface MarkdownNodeLike {
  attrs: Record<string, unknown>;
}

interface MarkdownItState {
  src: string;
  pos: number;
  posMax: number;
  bMarks: number[];
  tShift: number[];
  eMarks: number[];
  line: number;
  push: (type: string, tag: string, nesting: number) => {
    content: string;
    map?: [number, number];
    attrSet?: (name: string, value: string) => void;
  };
}

interface MarkdownItLike {
  block: {
    ruler: {
      before: (
        beforeName: string,
        ruleName: string,
        fn: (state: MarkdownItState, startLine: number, endLine: number, silent: boolean) => boolean,
      ) => void;
    };
  };
  inline: {
    ruler: {
      after: (
        afterName: string,
        ruleName: string,
        fn: (state: MarkdownItState, silent: boolean) => boolean,
      ) => void;
    };
  };
  renderer: {
    rules: Record<string, ((tokens: { content: string }[], idx: number) => string) | undefined>;
  };
  utils: {
    escapeHtml: (value: string) => string;
  };
}

const escapeAttr = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export interface EditMathTarget {
  latex: string;
  display: boolean;
  pos: number | null;
}

export interface EditMermaidTarget {
  code: string;
  pos: number | null;
}

/**
 * Renders ```mermaid fenced code blocks as live SVG diagrams in the visual editor
 * while keeping the canonical Markdown round-trip intact. Clicking the diagram or
 * its Edit button opens the dedicated MermaidModal.
 */
export const MermaidBlock = Node.create<{ onEdit?: (target: EditMermaidTarget) => void }>({
  name: 'mermaidBlock',
  group: 'block',
  atom: true,
  draggable: true,

  addOptions() {
    return { onEdit: undefined };
  },

  addAttributes() {
    return {
      code: {
        default: '',
        parseHTML: (element: HTMLElement) =>
          element.querySelector('code')?.textContent ?? element.textContent ?? '',
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'pre',
        priority: 60,
        preserveWhitespace: 'full',
        getAttrs: (element: HTMLElement) => {
          const code = element.querySelector('code');
          if (!code) return false;
          const isMermaid =
            code.classList.contains('language-mermaid') ||
            code.getAttribute('class')?.split(/\s+/).includes('language-mermaid');
          if (!isMermaid) return false;
          return { code: (code.textContent ?? '').replace(/\n$/, '') };
        },
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'pre',
      mergeAttributes(HTMLAttributes, { 'data-mermaid-block': 'true' }),
      ['code', { class: 'language-mermaid' }, String(node.attrs.code ?? '')],
    ];
  },

  addNodeView() {
    const onEdit = this.options.onEdit;
    return ({ node: initialNode, getPos }) => {
      let currentNode = initialNode;
      let disposed = false;

      const root = document.createElement('div');
      root.className = 'wysiwyg-embed wysiwyg-embed--mermaid';
      root.contentEditable = 'false';

      const head = document.createElement('div');
      head.className = 'wysiwyg-embed__head';

      const label = document.createElement('span');
      label.className = 'wysiwyg-embed__label';
      label.textContent = 'Mermaid diagram';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'wysiwyg-embed__edit';
      editBtn.textContent = 'Edit';
      editBtn.setAttribute('aria-label', 'Edit Mermaid diagram');

      const triggerEdit = (event: MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();
        const pos = typeof getPos === 'function' ? getPos() : null;
        onEdit?.({ code: String(currentNode.attrs.code ?? ''), pos: typeof pos === 'number' ? pos : null });
      };
      editBtn.addEventListener('click', triggerEdit);

      head.append(label, editBtn);

      const canvas = document.createElement('div');
      canvas.className = 'wysiwyg-embed__body';
      canvas.title = 'Click to edit Mermaid diagram';
      canvas.addEventListener('click', triggerEdit);

      root.append(head, canvas);

      const render = (source: string) => {
        if (!source.trim()) {
          canvas.textContent = 'Empty Mermaid diagram — click Edit to add syntax.';
          return;
        }
        canvas.textContent = 'Rendering diagram…';
        void renderMermaidSvg(source).then((result) => {
          if (disposed) return;
          if ('error' in result) {
            const err = document.createElement('div');
            err.className = 'wysiwyg-embed__error';
            err.textContent = result.error;
            const pre = document.createElement('pre');
            pre.textContent = source;
            canvas.replaceChildren(err, pre);
          } else {
            canvas.innerHTML = result.svg;
          }
        });
      };

      render(String(currentNode.attrs.code ?? ''));

      return {
        dom: root,
        update(updatedNode) {
          if (updatedNode.type.name !== 'mermaidBlock') return false;
          const prevCode = String(currentNode.attrs.code ?? '');
          const nextCode = String(updatedNode.attrs.code ?? '');
          currentNode = updatedNode;
          if (prevCode !== nextCode) render(nextCode);
          return true;
        },
        destroy() {
          disposed = true;
        },
        ignoreMutation: () => true,
        stopEvent: (event) => root.contains(event.target as globalThis.Node),
      };
    };
  },

  addStorage() {
    return {
      markdown: {
        serialize(state: MarkdownSerializeState, node: MarkdownNodeLike) {
          const code = String(node.attrs.code ?? '').replace(/\n$/, '');
          state.write(`\`\`\`mermaid\n${code}\n\`\`\``);
          state.closeBlock(node);
        },
        parse: {},
      },
    };
  },
});

const installMathBlockRule = (md: MarkdownItLike) => {
  if (md.renderer.rules.sintaks_math_block) return;

  md.block.ruler.before('fence', 'sintaks_math_block', (state, startLine, endLine, silent) => {
    const startPos = state.bMarks[startLine]! + state.tShift[startLine]!;
    const maxPos = state.eMarks[startLine]!;
    if (startPos + 2 > maxPos) return false;
    if (state.src.slice(startPos, startPos + 2) !== '$$') return false;

    const restOfFirstLine = state.src.slice(startPos + 2, maxPos);
    const singleLineClose = restOfFirstLine.indexOf('$$');
    if (singleLineClose !== -1 && restOfFirstLine.slice(singleLineClose + 2).trim() === '') {
      if (silent) return true;
      const token = state.push('sintaks_math_block', 'div', 0);
      token.content = restOfFirstLine.slice(0, singleLineClose).trim();
      token.map = [startLine, startLine + 1];
      state.line = startLine + 1;
      return true;
    }

    let nextLine = startLine;
    let found = false;
    while (nextLine + 1 < endLine) {
      nextLine += 1;
      const lineStart = state.bMarks[nextLine]! + state.tShift[nextLine]!;
      const lineEnd = state.eMarks[nextLine]!;
      const lineText = state.src.slice(lineStart, lineEnd).trim();
      if (lineText === '$$') {
        found = true;
        break;
      }
    }
    if (!found) return false;
    if (silent) return true;

    const contentLines: string[] = [];
    if (restOfFirstLine.trim()) contentLines.push(restOfFirstLine);
    for (let i = startLine + 1; i < nextLine; i += 1) {
      contentLines.push(state.src.slice(state.bMarks[i]!, state.eMarks[i]!));
    }

    const token = state.push('sintaks_math_block', 'div', 0);
    token.content = contentLines.join('\n').trim();
    token.map = [startLine, nextLine + 1];
    state.line = nextLine + 1;
    return true;
  });

  md.renderer.rules.sintaks_math_block = (tokens, idx) => {
    const content = tokens[idx]?.content ?? '';
    return `<div data-math-block="true" data-latex="${escapeAttr(content)}"></div>\n`;
  };
};

const installMathInlineRule = (md: MarkdownItLike) => {
  if (md.renderer.rules.sintaks_math_inline) return;

  md.inline.ruler.after('escape', 'sintaks_math_inline', (state, silent) => {
    const start = state.pos;
    if (state.src[start] !== '$') return false;
    if (state.src[start + 1] === '$' || state.src[start + 1] === ' ' || start + 1 >= state.posMax) {
      return false;
    }

    let end = start + 1;
    while (end < state.posMax) {
      if (state.src[end] === '\\') {
        end += 2;
        continue;
      }
      if (state.src[end] === '$') break;
      if (state.src[end] === '\n') return false;
      end += 1;
    }

    if (end >= state.posMax || state.src[end] !== '$') return false;
    const prev = state.src[end - 1];
    if (prev === ' ' || end === start + 1) return false;
    const content = state.src.slice(start + 1, end);
    if (!silent) {
      const token = state.push('sintaks_math_inline', 'span', 0);
      token.content = content;
    }
    state.pos = end + 1;
    return true;
  });

  md.renderer.rules.sintaks_math_inline = (tokens, idx) => {
    const content = tokens[idx]?.content ?? '';
    return `<span data-math-inline="true" data-latex="${escapeAttr(content)}"></span>`;
  };
};

/**
 * Display KaTeX math block (`$$ ... $$`) rendered visually with click-to-edit modal.
 */
export const MathBlock = Node.create<{ onEdit?: (target: EditMathTarget) => void }>({
  name: 'mathBlock',
  group: 'block',
  atom: true,
  draggable: true,

  addOptions() {
    return { onEdit: undefined };
  },

  addAttributes() {
    return {
      latex: {
        default: '',
        parseHTML: (element: HTMLElement) =>
          element.getAttribute('data-latex') ?? element.textContent ?? '',
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-math-block="true"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-math-block': 'true',
        'data-latex': String(node.attrs.latex ?? ''),
      }),
    ];
  },

  addNodeView() {
    const onEdit = this.options.onEdit;
    return ({ node: initialNode, getPos }) => {
      let currentNode = initialNode;
      let disposed = false;

      const root = document.createElement('div');
      root.className = 'wysiwyg-embed wysiwyg-embed--math';
      root.contentEditable = 'false';

      const head = document.createElement('div');
      head.className = 'wysiwyg-embed__head';

      const label = document.createElement('span');
      label.className = 'wysiwyg-embed__label';
      label.textContent = 'KaTeX math';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'wysiwyg-embed__edit';
      editBtn.textContent = 'Edit';
      editBtn.setAttribute('aria-label', 'Edit KaTeX math');

      const triggerEdit = (event: MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();
        const pos = typeof getPos === 'function' ? getPos() : null;
        onEdit?.({
          latex: String(currentNode.attrs.latex ?? ''),
          display: true,
          pos: typeof pos === 'number' ? pos : null,
        });
      };
      editBtn.addEventListener('click', triggerEdit);

      head.append(label, editBtn);

      const body = document.createElement('div');
      body.className = 'wysiwyg-embed__body';
      body.title = 'Click to edit math expression';
      body.addEventListener('click', triggerEdit);

      root.append(head, body);

      const render = (latex: string) => {
        void renderMathHtml(latex, true).then((result) => {
          if (disposed) return;
          if ('error' in result) {
            body.textContent = `$$ ${latex} $$`;
          } else {
            body.innerHTML = result.html || `$$ ${latex} $$`;
          }
        });
      };

      render(String(currentNode.attrs.latex ?? ''));

      return {
        dom: root,
        update(updatedNode) {
          if (updatedNode.type.name !== 'mathBlock') return false;
          const prev = String(currentNode.attrs.latex ?? '');
          const next = String(updatedNode.attrs.latex ?? '');
          currentNode = updatedNode;
          if (prev !== next) render(next);
          return true;
        },
        destroy() {
          disposed = true;
        },
        ignoreMutation: () => true,
        stopEvent: (event) => root.contains(event.target as globalThis.Node),
      };
    };
  },

  addStorage() {
    return {
      markdown: {
        serialize(state: MarkdownSerializeState, node: MarkdownNodeLike) {
          const latex = String(node.attrs.latex ?? '').trim();
          state.write(`$$\n${latex}\n$$`);
          state.closeBlock(node);
        },
        parse: {
          setup(md: unknown) {
            installMathBlockRule(md as MarkdownItLike);
          },
        },
      },
    };
  },
});

/**
 * Inline KaTeX math (`$ ... $`) rendered visually with click-to-edit modal.
 */
export const MathInline = Node.create<{ onEdit?: (target: EditMathTarget) => void }>({
  name: 'mathInline',
  group: 'inline',
  inline: true,
  atom: true,

  addOptions() {
    return { onEdit: undefined };
  },

  addAttributes() {
    return {
      latex: {
        default: '',
        parseHTML: (element: HTMLElement) =>
          element.getAttribute('data-latex') ?? element.textContent ?? '',
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-math-inline="true"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-math-inline': 'true',
        'data-latex': String(node.attrs.latex ?? ''),
      }),
    ];
  },

  addNodeView() {
    const onEdit = this.options.onEdit;
    return ({ node: initialNode, getPos }) => {
      let currentNode = initialNode;
      let disposed = false;

      const el = document.createElement('span');
      el.className = 'wysiwyg-math-inline';
      el.contentEditable = 'false';
      el.title = 'Click to edit math';
      el.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const pos = typeof getPos === 'function' ? getPos() : null;
        onEdit?.({
          latex: String(currentNode.attrs.latex ?? ''),
          display: false,
          pos: typeof pos === 'number' ? pos : null,
        });
      });

      const render = (latex: string) => {
        void renderMathHtml(latex, false).then((result) => {
          if (disposed) return;
          if ('error' in result) el.textContent = `$${latex}$`;
          else el.innerHTML = result.html || `$${latex}$`;
        });
      };

      render(String(currentNode.attrs.latex ?? ''));

      return {
        dom: el,
        update(updatedNode) {
          if (updatedNode.type.name !== 'mathInline') return false;
          const prev = String(currentNode.attrs.latex ?? '');
          const next = String(updatedNode.attrs.latex ?? '');
          currentNode = updatedNode;
          if (prev !== next) render(next);
          return true;
        },
        destroy() {
          disposed = true;
        },
        ignoreMutation: () => true,
        stopEvent: (event) => el.contains(event.target as globalThis.Node),
      };
    };
  },

  addStorage() {
    return {
      markdown: {
        serialize(state: MarkdownSerializeState, node: MarkdownNodeLike) {
          const latex = String(node.attrs.latex ?? '').trim();
          state.write(`$${latex}$`);
        },
        parse: {
          setup(md: unknown) {
            installMathInlineRule(md as MarkdownItLike);
          },
        },
      },
    };
  },
});
