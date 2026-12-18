import { diffLines } from 'diff';

export interface DiffLine {
  kind: 'context' | 'add' | 'remove';
  value: string;
}

export interface DiffSummary {
  lines: DiffLine[];
  added: number;
  removed: number;
  unchanged: boolean;
}

const toLines = (value: string): string[] => value.replace(/\n$/, '').split('\n');

/** Line diff against the original paste/open snapshot, used by the diff panel. */
export const computeLineDiff = (original: string, current: string): DiffSummary => {
  if (original === current) {
    return { lines: [], added: 0, removed: 0, unchanged: true };
  }

  const parts = diffLines(original, current);
  const lines: DiffLine[] = [];
  let added = 0;
  let removed = 0;

  for (const part of parts) {
    const kind: DiffLine['kind'] = part.added ? 'add' : part.removed ? 'remove' : 'context';
    if (part.added) added += part.count;
    if (part.removed) removed += part.count;
    for (const line of toLines(part.value)) {
      lines.push({ kind, value: line });
    }
  }

  return { lines, added, removed, unchanged: false };
};

export interface DiffHunk {
  index: number;
  removed: string;
  added: string;
}

/** Groups the line diff into revertible hunks (a removed/added pair counts once). */
export const diffHunks = (original: string, current: string): DiffHunk[] => {
  const parts = diffLines(original, current);
  const hunks: DiffHunk[] = [];
  let index = 0;

  for (let position = 0; position < parts.length; position += 1) {
    const part = parts[position];
    if (!part) continue;
    const next = parts[position + 1];

    if (part.removed) {
      if (next?.added) {
        hunks.push({ index, removed: part.value, added: next.value });
        position += 1;
      } else {
        hunks.push({ index, removed: part.value, added: '' });
      }
      index += 1;
    } else if (part.added) {
      hunks.push({ index, removed: '', added: part.value });
      index += 1;
    }
  }

  return hunks;
};

/** Rebuilds the document with one hunk restored to its original text. */
export const revertHunk = (original: string, current: string, hunkIndex: number): string => {
  const parts = diffLines(original, current);
  let output = '';
  let index = 0;

  for (let position = 0; position < parts.length; position += 1) {
    const part = parts[position];
    if (!part) continue;
    const next = parts[position + 1];

    if (part.removed) {
      const added = next?.added ? next.value : '';
      output += index === hunkIndex ? part.value : added;
      if (next?.added) position += 1;
      index += 1;
    } else if (part.added) {
      output += index === hunkIndex ? '' : part.value;
      index += 1;
    } else {
      output += part.value;
    }
  }

  return output;
};
