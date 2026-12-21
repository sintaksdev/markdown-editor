import Image from '@tiptap/extension-image';
import { Node, mergeAttributes } from '@tiptap/core';

const escapeMarkdownAlt = (value: string): string => value.replace(/[[\]]/g, '').trim();

interface MarkdownSerializeState {
  write: (text: string) => void;
  closeBlock: (node: unknown) => void;
}

interface MarkdownNodeLike {
  attrs: Record<string, unknown>;
}

/**
 * Image node that also round-trips through Markdown (`![alt](src)`), so images in
 * AI output survive a WYSIWYG edit instead of being dropped by the parser.
 */
export const MarkdownImage = Image.extend({
  addStorage() {
    return {
      markdown: {
        serialize(state: MarkdownSerializeState, node: MarkdownNodeLike) {
          const alt = escapeMarkdownAlt(String(node.attrs.alt ?? ''));
          const title = node.attrs.title ? ` "${String(node.attrs.title).replace(/"/g, '\\"')}"` : '';
          state.write(`![${alt}](${node.attrs.src ?? ''}${title})`);
        },
        parse: {},
      },
    };
  },
}).configure({ inline: false, allowBase64: true });

const readSrc = (element: HTMLElement): string | null =>
  element.getAttribute('src') ?? element.querySelector('source[src]')?.getAttribute('src') ?? null;

/**
 * Video and audio blocks. They are atoms in the ProseMirror schema and serialize
 * back to raw HTML, which is valid Markdown and keeps the media playable.
 */
export const MediaBlock = Node.create({
  name: 'mediaBlock',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      kind: {
        default: 'video',
        parseHTML: (element: HTMLElement) => element.tagName.toLowerCase(),
      },
      src: {
        default: null,
        parseHTML: (element: HTMLElement) => readSrc(element),
      },
      poster: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute('poster'),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'video' }, { tag: 'audio' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const kind = node.attrs.kind === 'audio' ? 'audio' : 'video';
    return [
      kind,
      mergeAttributes(HTMLAttributes, {
        controls: '',
        src: node.attrs.src,
        ...(kind === 'video' && node.attrs.poster ? { poster: node.attrs.poster } : {}),
      }),
    ];
  },

  addStorage() {
    return {
      markdown: {
        serialize(state: MarkdownSerializeState, node: MarkdownNodeLike) {
          const kind = node.attrs.kind === 'audio' ? 'audio' : 'video';
          const src = String(node.attrs.src ?? '').replace(/"/g, '&quot;');
          state.write(`<${kind} controls src="${src}"></${kind}>`);
          state.closeBlock(node);
        },
        parse: {},
      },
    };
  },
});
