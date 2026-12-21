/**
 * Rewrites the info string of the nth fenced code block, so the preview language
 * badge can retag a block without touching the rest of the document.
 */
export const setFenceLanguage = (content: string, index: number, language: string): string => {
  const lines = content.split('\n');
  const info = language.trim().replace(/\s+/g, ' ');
  let fenceIndex = -1;
  let marker: string | null = null;

  for (let position = 0; position < lines.length; position += 1) {
    const line = lines[position] ?? '';
    const opening = /^(\s*)(`{3,}|~{3,})(.*)$/.exec(line);

    if (marker === null) {
      if (!opening?.[2]) continue;
      fenceIndex += 1;
      if (fenceIndex === index) {
        lines[position] = `${opening[1] ?? ''}${opening[2]}${info}`;
        return lines.join('\n');
      }
      marker = opening[2][0] ?? '`';
      continue;
    }

    const closing = new RegExp(`^\\s*${marker === '`' ? '`' : '~'}{3,}\\s*$`);
    if (closing.test(line)) marker = null;
  }

  return content;
};
