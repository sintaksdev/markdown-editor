export interface TextStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  lines: number;
  readingMinutes: number;
  estimatedTokens: number;
}

export const computeStats = (content: string): TextStats => {
  const trimmed = content.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  const characters = content.length;
  const charactersNoSpaces = content.replace(/\s/g, '').length;
  const lines = content ? content.split('\n').length : 0;
  return {
    words,
    characters,
    charactersNoSpaces,
    lines,
    readingMinutes: Math.max(words > 0 ? 1 : 0, Math.round(words / 220)),
    estimatedTokens: Math.ceil(characters / 4),
  };
};

export const formatNumber = (value: number): string => value.toLocaleString('en-US');
