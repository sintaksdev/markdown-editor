import type { DocType } from '../types';
import { cleanHtmlPreamble } from './html';
import { normalizeHeadings } from './headings';
import { fixListIndentation } from './lists';
import { stripAiPreamble } from './preamble';
import { unwrapOuterCodeFence } from './fences';

export type CleanupStepId = 'html' | 'fences' | 'preamble' | 'headings' | 'lists';

export interface CleanupStep {
  id: CleanupStepId;
  label: string;
  hint: string;
  types: DocType[];
  apply: (content: string) => string;
}

export const CLEANUP_STEPS: CleanupStep[] = [
  {
    id: 'html',
    label: 'Extract HTML document',
    hint: 'Pull the document out of chat prose or a fenced block.',
    types: ['html'],
    apply: cleanHtmlPreamble,
  },
  {
    id: 'fences',
    label: 'Unwrap outer code fence',
    hint: 'Remove a whole-response ```markdown wrapper.',
    types: ['markdown'],
    apply: (content) => unwrapOuterCodeFence(content).content,
  },
  {
    id: 'preamble',
    label: 'Strip AI preamble and closer',
    hint: 'Remove "Sure! Here is..." and "Let me know if...".',
    types: ['markdown'],
    apply: stripAiPreamble,
  },
  {
    id: 'headings',
    label: 'Normalize heading levels',
    hint: 'Shift H3 starts to H1 and fix missing spaces after #.',
    types: ['markdown'],
    apply: normalizeHeadings,
  },
  {
    id: 'lists',
    label: 'Fix list indentation and numbering',
    hint: 'Two-space nesting and renumbered ordered lists.',
    types: ['markdown'],
    apply: fixListIndentation,
  },
];

export const defaultStepsFor = (type: DocType): CleanupStepId[] =>
  type === 'html' ? ['html'] : ['fences', 'preamble', 'headings', 'lists'];

export const runCleanup = (
  content: string,
  type: DocType,
  steps: CleanupStepId[] = defaultStepsFor(type),
): string =>
  CLEANUP_STEPS.filter((step) => steps.includes(step.id) && step.types.includes(type)).reduce(
    (current, step) => step.apply(current),
    content,
  );

export { cleanHtmlPreamble, normalizeHeadings, fixListIndentation, stripAiPreamble, unwrapOuterCodeFence };
