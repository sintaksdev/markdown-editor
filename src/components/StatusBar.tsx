import { useMemo } from 'preact/hooks';
import { computeStats, formatNumber } from '../lib/stats';
import type { DocType } from '../lib/types';
import { t } from '../lib/i18n';

interface StatusBarProps {
  content: string;
  type: DocType;
  saveState: 'saved' | 'saving' | 'dirty' | 'error';
}

const SAVE_LABEL: Record<StatusBarProps['saveState'], string> = {
  saved: 'Saved locally',
  saving: 'Saving…',
  dirty: 'Unsaved changes',
  error: 'Storage unavailable',
};

export default function StatusBar({ content, type, saveState }: StatusBarProps) {
  const stats = useMemo(() => computeStats(content), [content]);

  return (
    <footer class="statusbar">
      <span>
        <span class="statusbar__dot" data-state={saveState} aria-hidden="true" />
        {SAVE_LABEL[saveState]}
      </span>
      <span>
        <strong>{formatNumber(stats.words)}</strong> {t('status.words', 'words')}
      </span>
      <span>
        <strong>{formatNumber(stats.characters)}</strong> {t('status.chars', 'chars')}
      </span>
      <span class="statusbar__desktop">
        ~<strong>{formatNumber(stats.estimatedTokens)}</strong> {t('status.tokens', 'tokens')}
      </span>
      <span class="statusbar__desktop">
        {stats.readingMinutes} min {t('status.read', 'read')}
      </span>
      <span class="statusbar__spacer" />
      <span>{type === 'markdown' ? 'Markdown' : 'HTML'}</span>
    </footer>
  );
}
