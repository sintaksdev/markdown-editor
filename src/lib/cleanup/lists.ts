const FENCE = /^\s*(`{3,}|~{3,})/;
const LIST_ITEM = /^([ \t]*)([-*+]|\d+[.)])([ \t]+)(.*)$/;

const indentWidth = (value: string): number => {
  let width = 0;
  for (const char of value) width += char === '\t' ? 2 : 1;
  return width;
};

/**
 * Normalizes nested list indentation to two spaces per level and renumbers
 * ordered lists so an AI response that jumps from 1 to 5 renders correctly.
 */
export const fixListIndentation = (content: string): string => {
  const lines = content.split('\n');
  let inFence = false;

  const listLines = lines.map((line) => {
    if (FENCE.test(line)) {
      inFence = !inFence;
      return { line, isItem: false, indent: 0 };
    }
    if (inFence) return { line, isItem: false, indent: 0 };
    const match = LIST_ITEM.exec(line);
    if (!match) return { line, isItem: false, indent: 0 };
    return { line, isItem: true, indent: indentWidth(match[1] ?? '') };
  });

  const indents = listLines.filter((entry) => entry.isItem && entry.indent > 0).map((entry) => entry.indent);
  const step = indents.length > 0 ? Math.min(...indents) : 2;

  const counters: number[] = [];

  inFence = false;
  return listLines
    .map((entry) => {
      if (FENCE.test(entry.line)) {
        inFence = !inFence;
        return entry.line;
      }
      if (inFence) return entry.line;
      if (!entry.isItem) {
        // A real paragraph ends the current list; blank lines inside it do not.
        if (entry.line.trim() && !/^\s/.test(entry.line)) counters.length = 0;
        return entry.line;
      }

      const match = LIST_ITEM.exec(entry.line);
      if (!match) return entry.line;
      const marker = match[2] ?? '-';
      const text = match[4] ?? '';
      const depth = Math.min(8, Math.round(entry.indent / Math.max(1, step)));
      counters.length = depth + 1;

      let nextMarker = marker;
      if (/^\d/.test(marker)) {
        const start = Number(marker.replace(/[.)]$/, '')) || 1;
        counters[depth] = counters[depth] === undefined ? start : (counters[depth] ?? 0) + 1;
        const suffix = marker.endsWith(')') ? ')' : '.';
        nextMarker = `${counters[depth]}${suffix}`;
      }

      return `${'  '.repeat(depth)}${nextMarker} ${text}`;
    })
    .join('\n');
};
