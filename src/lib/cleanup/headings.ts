const FENCE = /^\s*(`{3,}|~{3,})/;
const ATX = /^(#{1,6})([^#\s].*)?$/;

/**
 * Fixes the two most common AI heading problems: a missing space after `#`
 * (`##Title`) and documents that start at H2/H3 with no H1.
 */
export const normalizeHeadings = (content: string): string => {
  const lines = content.split('\n');
  let inFence = false;

  const fixed = lines.map((line) => {
    if (FENCE.test(line)) {
      inFence = !inFence;
      return line;
    }
    if (inFence) return line;
    const match = ATX.exec(line);
    if (!match?.[1]) return line;
    const hashes = match[1];
    const rest = match[2];
    if (rest === undefined) return line;
    return `${hashes} ${rest.trimStart()}`;
  });

  let minimum = 7;
  inFence = false;
  for (const line of fixed) {
    if (FENCE.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = /^(#{1,6})\s+\S/.exec(line);
    if (match?.[1]) minimum = Math.min(minimum, match[1].length);
  }

  if (minimum === 7 || minimum === 1) return fixed.join('\n');
  const shift = minimum - 1;

  inFence = false;
  return fixed
    .map((line) => {
      if (FENCE.test(line)) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line;
      const match = /^(#{1,6})(\s+)(.*)$/.exec(line);
      if (!match?.[1]) return line;
      const level = Math.min(6, Math.max(1, match[1].length - shift));
      return `${'#'.repeat(level)}${match[2]}${match[3]}`;
    })
    .join('\n');
};
