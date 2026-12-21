import type { HtmlCommand, HtmlEditorAdapter } from './htmlAdapter';

const BLOCK_COMMANDS: Partial<Record<HtmlCommand, string>> = {
  h1: '<h1>',
  h2: '<h2>',
  h3: '<h3>',
  paragraph: '<p>',
  quote: '<blockquote>',
  codeblock: '<pre>',
};

const STATE_COMMANDS: Partial<Record<HtmlCommand, string>> = {
  bold: 'bold',
  italic: 'italic',
  underline: 'underline',
  strike: 'strikeThrough',
  bullet: 'insertUnorderedList',
  ordered: 'insertOrderedList',
};

const TABLE_HTML =
  '<table><thead><tr><th>Header</th><th>Header</th><th>Header</th></tr></thead>' +
  '<tbody><tr><td></td><td></td><td></td></tr><tr><td></td><td></td><td></td></tr></tbody></table><p></p>';

/**
 * Minimal HTML engine built on contenteditable + execCommand. It keeps the DOM
 * (and therefore classes, inline styles and data attributes) exactly as the AI
 * produced it, costs nothing in bundle size, and works on mobile browsers.
 */
export const createContentEditableAdapter = (): HtmlEditorAdapter => {
  let host: HTMLElement | null = null;
  let notify: ((bodyHtml: string) => void) | null = null;

  const emit = () => {
    if (host) notify?.(host.innerHTML);
  };

  const handleInput = () => emit();

  const selectionInside = (): boolean => {
    if (!host) return false;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return false;
    const range = selection.getRangeAt(0);
    return host.contains(range.commonAncestorContainer);
  };

  const closestBlock = (): HTMLElement | null => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || !host) return null;
    let node: Node | null = selection.getRangeAt(0).startContainer;
    while (node && node !== host) {
      if (node instanceof HTMLElement) {
        if (/^(H1|H2|H3|P|BLOCKQUOTE|PRE|LI|DIV)$/.test(node.tagName)) return node;
      }
      node = node.parentNode;
    }
    return null;
  };

  return {
    mount(element, bodyHtml, onChange) {
      host = element;
      notify = onChange;
      host.innerHTML = bodyHtml;
      host.setAttribute('contenteditable', 'true');
      host.setAttribute('role', 'textbox');
      host.setAttribute('aria-multiline', 'true');
      host.addEventListener('input', handleInput);
    },

    setHtml(bodyHtml) {
      if (!host || host.innerHTML === bodyHtml) return;
      const focused = document.activeElement === host;
      host.innerHTML = bodyHtml;
      if (focused) {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(host);
        range.collapse(false);
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
    },

    getHtml: () => host?.innerHTML ?? '',

    focus: () => host?.focus(),

    insertHtml(html) {
      if (!host) return;
      host.focus();
      document.execCommand('insertHTML', false, html);
      emit();
    },

    exec(command, value) {
      if (!host) return;
      host.focus();

      if (command === 'table') {
        document.execCommand('insertHTML', false, TABLE_HTML);
        emit();
        return;
      }

      if (command === 'image') {
        const url = window.prompt('Image URL (data: or https:)', value ?? 'https://');
        if (!url?.trim()) return;
        document.execCommand(
          'insertHTML',
          false,
          `<img src="${url.trim().replace(/"/g, '&quot;')}" alt="">`,
        );
        emit();
        return;
      }

      if (command === 'rule') {
        document.execCommand('insertHorizontalRule');
        emit();
        return;
      }

      if (command === 'link') {
        const url = window.prompt('Link URL (leave empty to remove)', value ?? 'https://');
        if (url === null) return;
        if (!url.trim()) {
          document.execCommand('unlink');
        } else {
          document.execCommand('createLink', false, url.trim());
        }
        emit();
        return;
      }

      const block = BLOCK_COMMANDS[command];
      if (block) {
        const current = closestBlock();
        const tag = block.replace(/[<>]/g, '').toUpperCase();
        document.execCommand('formatBlock', false, current?.tagName === tag ? '<p>' : block);
        emit();
        return;
      }

      switch (command) {
        case 'strike':
          document.execCommand('strikeThrough');
          break;
        case 'bullet':
          document.execCommand('insertUnorderedList');
          break;
        case 'ordered':
          document.execCommand('insertOrderedList');
          break;
        case 'undo':
          document.execCommand('undo');
          break;
        case 'redo':
          document.execCommand('redo');
          break;
        case 'removeFormat':
          document.execCommand('removeFormat');
          break;
        default:
          document.execCommand(command);
          break;
      }
      emit();
    },

    isActive(command) {
      if (!host || !selectionInside()) return false;
      const stateCommand = STATE_COMMANDS[command];
      if (stateCommand) {
        try {
          return document.queryCommandState(stateCommand);
        } catch {
          return false;
        }
      }
      const block = BLOCK_COMMANDS[command];
      if (block) {
        return closestBlock()?.tagName === block.replace(/[<>]/g, '').toUpperCase();
      }
      return false;
    },

    destroy() {
      host?.removeEventListener('input', handleInput);
      host = null;
      notify = null;
    },
  };
};
