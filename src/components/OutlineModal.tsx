import { useMemo } from 'preact/hooks';
import { htmlOutline, markdownOutline, type OutlineEntry } from '../lib/outline';
import type { DocType } from '../lib/types';
import Modal from './Modal';

interface OutlineModalProps {
  content: string;
  type: DocType;
  onJump: (index: number, entry: OutlineEntry) => void;
  onClose: () => void;
}

export default function OutlineModal({ content, type, onJump, onClose }: OutlineModalProps) {
  const entries = useMemo(
    () => (type === 'markdown' ? markdownOutline(content) : htmlOutline(content)),
    [content, type],
  );

  return (
    <Modal
      title="Outline"
      onClose={onClose}
      footer={
        <button type="button" class="btn btn--primary" onClick={onClose}>
          Close
        </button>
      }
    >
      {entries.length === 0 ? (
        <p class="pane__note">
          {type === 'markdown'
            ? 'No headings yet. Start a line with # to add one.'
            : 'No <h1>–<h6> headings found in this document.'}
        </p>
      ) : (
        <nav class="outline" aria-label="Document outline">
          {entries.map((entry, index) => (
            <button
              key={`${entry.line}-${entry.text}-${index}`}
              type="button"
              data-level={entry.level}
              onClick={() => {
                onJump(index, entry);
                onClose();
              }}
            >
              {entry.text}
            </button>
          ))}
        </nav>
      )}
    </Modal>
  );
}
