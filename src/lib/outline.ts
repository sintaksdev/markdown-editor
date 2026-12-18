export interface OutlineEntry {
  level: number;
  text: string;
  line: number;
}

const stripInlineMarkdown = (text: string): string =>
  text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~]/g, '')
    .replace(/<[^>]+>/g, '')
    .trim();

/** Extracts heading outline entries from Markdown, ignoring fenced code. */
export const markdownOutline = (content: string): OutlineEntry[] => {
  const entries: OutlineEntry[] = [];
  const lines = content.split('\n');
  let inFence = false;

  lines.forEach((line, index) => {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      return;
    }
    if (inFence) return;
    const match = /^(#{1,6})\s+(.*)$/.exec(line);
    if (!match?.[1] || !match[2]) return;
    const text = stripInlineMarkdown(match[2]);
    if (!text) return;
    entries.push({ level: match[1].length, text, line: index + 1 });
  });

  return entries;
};

/** Extracts heading outline entries from HTML. */
export const htmlOutline = (content: string): OutlineEntry[] => {
  const doc = new DOMParser().parseFromString(content, 'text/html');
  return Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6'))
    .map((element, index) => ({
      level: Number(element.tagName.slice(1)),
      text: element.textContent?.trim() ?? '',
      line: index + 1,
    }))
    .filter((entry) => entry.text.length > 0);
};
