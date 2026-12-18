const OPENERS = [
  /^(sure|certainly|of course|absolutely|no problem|great question|got it)\b/i,
  /^(here'?s|here is|here are|below is|below are|the following is)\b/i,
  /^(i'?ve|i have)\s+(created|written|prepared|put together|generated|updated)\b/i,
  /^(this is|that'?s)\s+(the|a|an)\s+(complete|full|updated|revised)\b/i,
];

const CLOSERS = [
  /^(let me know|let me know if|hope (this|that|it) helps|hope you find|feel free to)\b/i,
  /^(if you (need|want|would like|have any)|would you like|happy to help|i can also)\b/i,
  /^(note:|disclaimer:)\s*(this|the above)\b/i,
];

const STRUCTURE_START = /^\s*(#{1,6}\s|[-*+]\s|\d+[.)]\s|>|```|~~~|\||<[a-z!/])/i;

const looksLikePreamble = (line: string, patterns: RegExp[]): boolean => {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 220) return false;
  if (STRUCTURE_START.test(trimmed)) return false;
  return patterns.some((pattern) => pattern.test(trimmed));
};

const stripLeading = (lines: string[]): string[] => {
  let index = 0;
  while (index < lines.length) {
    const line = lines[index] ?? '';
    if (!line.trim()) {
      index += 1;
      continue;
    }
    if (!looksLikePreamble(line, OPENERS)) break;
    index += 1;
  }
  return index > 0 ? lines.slice(index) : lines;
};

const stripTrailing = (lines: string[]): string[] => {
  let index = lines.length;
  while (index > 0) {
    const line = lines[index - 1] ?? '';
    if (!line.trim()) {
      index -= 1;
      continue;
    }
    if (!looksLikePreamble(line, CLOSERS)) break;
    index -= 1;
  }
  return index < lines.length ? lines.slice(0, index) : lines;
};

/** Removes a chat opener that sits directly under an AI-written first heading. */
const stripAfterFirstHeading = (lines: string[]): string[] => {
  const firstIndex = lines.findIndex((line) => line.trim().length > 0);
  if (firstIndex === -1 || !/^#{1,6}\s/.test(lines[firstIndex] ?? '')) return lines;

  let nextIndex = firstIndex + 1;
  while (nextIndex < lines.length && !(lines[nextIndex] ?? '').trim()) nextIndex += 1;
  if (nextIndex >= lines.length) return lines;
  if (!looksLikePreamble(lines[nextIndex] ?? '', OPENERS)) return lines;

  const next = [...lines];
  next.splice(nextIndex, 1);
  return next;
};

/**
 * Removes conversational openers ("Sure! Here's the document") and closers
 * ("Let me know if you need changes") that chat assistants wrap around output.
 */
export const stripAiPreamble = (content: string): string => {
  const lines = content.split('\n');
  const stripped = stripTrailing(stripAfterFirstHeading(stripLeading(lines)));
  return stripped.join('\n').trim();
};
