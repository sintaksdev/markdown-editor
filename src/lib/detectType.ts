import type { DocType } from './types';

const FULL_DOCUMENT = /<!doctype\s+html|<html[\s>]|<head[\s>]|<body[\s>]/i;

const MARKDOWN_SIGNALS: RegExp[] = [
  /^#{1,6}\s+\S/m,
  /^```/m,
  /^\s*[-*+]\s+\S/m,
  /^\s*\d+[.)]\s+\S/m,
  /^\s*>\s+\S/m,
  /\[[^\]]+\]\([^)\s]+\)/,
  /^\|.*\|$/m,
  /^\s*---+\s*$/m,
];

const HTML_TAG = /<\/?[a-z][\w:-]*(\s[^<>]*)?\/?>/gi;

const INLINE_TAGS = new Set([
  'a', 'abbr', 'b', 'br', 'cite', 'code', 'em', 'i', 'img', 'kbd', 'mark',
  'q', 's', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'var',
]);

const tagNames = (markup: string): string[] =>
  (markup.match(/<\/?([a-z][\w:-]*)/gi) ?? []).map((tag) =>
    tag.replace(/[</]/g, '').toLowerCase(),
  );

/**
 * Decides whether pasted text is Markdown or an HTML document.
 * Full document envelopes win immediately; otherwise compare Markdown signals
 * against block-level HTML tag density so a snippet like `<div>hi</div>` stays
 * HTML while `# Title` with an inline `<span>` stays Markdown.
 */
export const detectType = (text: string): DocType => {
  const trimmed = text.trim();
  if (!trimmed) return 'markdown';
  if (FULL_DOCUMENT.test(trimmed)) return 'html';

  const markdownHits = MARKDOWN_SIGNALS.reduce(
    (hits, pattern) => hits + (pattern.test(trimmed) ? 1 : 0),
    0,
  );

  const tags = trimmed.match(HTML_TAG) ?? [];
  const names = tagNames(trimmed);
  const blockTags = names.filter((name) => !INLINE_TAGS.has(name));
  const tagChars = tags.reduce((total, tag) => total + tag.length, 0);
  const tagDensity = trimmed.length > 0 ? tagChars / trimmed.length : 0;

  if (blockTags.length >= 1 && tags.length >= 2 && tagDensity > 0.08) return 'html';
  if (markdownHits > 0) return 'markdown';
  if (blockTags.length >= 1 && tagDensity > 0.2) return 'html';
  return 'markdown';
};
