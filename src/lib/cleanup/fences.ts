const OUTER_FENCE = /^\s*(`{3,}|~{3,})([^\n`]*)\n([\s\S]*?)\n\1\s*$/;

const WRAPPER_LANGUAGES = new Set(['', 'markdown', 'md', 'html', 'htm', 'text', 'plain', 'plaintext', 'mdx']);

export interface UnwrapResult {
  content: string;
  unwrapped: boolean;
  language: string;
}

/**
 * Unwraps a response that was delivered as one whole fenced block
 * (```` ```markdown ... ``` ````). Inner content is returned untouched.
 */
export const unwrapOuterCodeFence = (content: string): UnwrapResult => {
  const trimmed = content.trim();
  const match = OUTER_FENCE.exec(trimmed);
  if (!match) return { content, unwrapped: false, language: '' };

  const language = (match[2] ?? '').trim().split(/\s+/)[0]?.toLowerCase() ?? '';
  if (!WRAPPER_LANGUAGES.has(language)) {
    return { content, unwrapped: false, language };
  }

  const inner = (match[3] ?? '').trim();
  if (!inner) return { content, unwrapped: false, language };

  return { content: inner, unwrapped: true, language };
};

export const unwrapOuterCodeFenceText = (content: string): string =>
  unwrapOuterCodeFence(content).content;
