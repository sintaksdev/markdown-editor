const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Turns plain clipboard text into paragraphs for a rich editor: blank lines
 * start a new paragraph and single line breaks stay as soft breaks. Nothing is
 * interpreted as markup, so pasting `<b>` shows the characters.
 */
export const plainTextToHtml = (text: string): string =>
  text
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .filter((block) => block.trim().length > 0)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br>')}</p>`)
    .join('');

/** Strips scripts, event handlers and other active content from pasted HTML. */
export const sanitizeClipboardHtml = async (html: string): Promise<string> => {
  const { default: DOMPurify } = await import('dompurify');
  return DOMPurify.sanitize(html, { USE_PROFILES: { html: true } });
};
