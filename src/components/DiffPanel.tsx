import { useEffect, useState } from 'preact/hooks';
import Modal from './Modal';

interface DiffPanelProps {
  original: string;
  current: string;
  onRevert: (content: string) => void;
  onClose: () => void;
}

interface Hunk {
  index: number;
  removed: string;
  added: string;
}

const splitLines = (value: string): string[] => (value ? value.replace(/\n$/, '').split('\n') : []);

export default function DiffPanel({ original, current, onRevert, onClose }: DiffPanelProps) {
  const [hunks, setHunks] = useState<Hunk[] | null>(null);
  const [revert, setRevert] = useState<((index: number) => string) | null>(null);

  useEffect(() => {
    let cancelled = false;
    void import('../lib/diff').then((module) => {
      if (cancelled) return;
      setHunks(module.diffHunks(original, current));
      setRevert(() => (index: number) => module.revertHunk(original, current, index));
    });
    return () => {
      cancelled = true;
    };
  }, [original, current]);

  return (
    <Modal
      title="Changes since original"
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" class="btn" onClick={() => onRevert(original)}>
            Restore original
          </button>
          <button type="button" class="btn btn--primary" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      {hunks === null ? <p class="pane__note">Computing diff…</p> : null}
      {hunks?.length === 0 ? <p class="pane__note">The document matches the original.</p> : null}
      {hunks && hunks.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {hunks.map((hunk) => (
            <div
              key={hunk.index}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
              }}
            >
              <div class="code-block__head">
                <span>hunk {hunk.index + 1}</span>
                <button
                  type="button"
                  class="code-block__copy"
                  onClick={() => {
                    const next = revert?.(hunk.index);
                    if (typeof next === 'string') onRevert(next);
                  }}
                >
                  Revert hunk
                </button>
              </div>
              <div class="diff" style={{ padding: '6px 0' }}>
                {splitLines(hunk.removed).map((line, index) => (
                  <div key={`r-${index}`} class="diff__line diff__line--remove">
                    − {line}
                  </div>
                ))}
                {splitLines(hunk.added).map((line, index) => (
                  <div key={`a-${index}`} class="diff__line diff__line--add">
                    + {line}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </Modal>
  );
}
