import { unwrapOuterCodeFence } from './fences';

const FENCED_BLOCK = /^\s*(`{3,}|~{3,})([^\n]*)\n([\s\S]*?)\n\1\s*$/;

/**
 * Cleans HTML answers that chat assistants wrap in prose or in a Markdown
 * fence: extracts the document, drops chatter before `<!doctype`/`<html`, and
 * keeps the markup itself byte-for-byte.
 */
export const cleanHtmlPreamble = (content: string): string => {
  const trimmed = content.trim();

  const fenced = FENCED_BLOCK.exec(trimmed);
  if (fenced) {
    const language = (fenced[2] ?? '').trim().toLowerCase();
    if (language === 'html' || language === 'htm' || language === '' || language === 'xml') {
      return (fenced[3] ?? '').trim();
    }
  }

  const unwrapped = unwrapOuterCodeFence(trimmed);
  if (unwrapped.unwrapped && /<(!doctype|html|head|body)[\s>]/i.test(unwrapped.content)) {
    return unwrapped.content;
  }

  const start = trimmed.search(/<!doctype\s+html|<html[\s>]/i);
  if (start > 0) {
    const before = trimmed.slice(0, start);
    if (!/<[a-z]/i.test(before)) return trimmed.slice(start);
  }

  return content;
};
