import { htmlToMarkdown } from './htmlToMd';
import { renderMarkdownRaw } from './markdown';
import { writeClipboardRich, writeClipboardText } from './fileIO';
import type { DocumentRecord } from './types';

export type CopyMode = 'markdown' | 'rich' | 'plain';

/** Converts rendered HTML to readable plain text, keeping block boundaries. */
export const htmlToPlainText = (html: string): string => {
  const withBreaks = html
    .replace(/<\/(p|div|li|h[1-6]|tr|blockquote|pre)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/t[dh]>/gi, '\t');
  const doc = new DOMParser().parseFromString(withBreaks, 'text/html');
  return (doc.body.textContent ?? '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

export const markdownToPlainText = (content: string): string =>
  htmlToPlainText(renderMarkdownRaw(content));

/**
 * Copies the active document in one of three shapes:
 * - markdown: canonical Markdown (HTML documents are converted first)
 * - rich: text/html + text/plain so Notion/Docs/Gmail keep formatting
 * - plain: readable text with no markup
 */
export const copyDocumentAs = async (doc: DocumentRecord, mode: CopyMode): Promise<boolean> => {
  if (mode === 'markdown') {
    const markdown = doc.type === 'markdown' ? doc.content : await htmlToMarkdown(doc.content);
    return writeClipboardText(markdown);
  }

  const html = doc.type === 'markdown' ? renderMarkdownRaw(doc.content) : doc.content;

  if (mode === 'rich') {
    return writeClipboardRich(html, htmlToPlainText(html));
  }

  return writeClipboardText(htmlToPlainText(html));
};
