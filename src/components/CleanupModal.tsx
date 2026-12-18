import { useEffect, useMemo, useState } from 'preact/hooks';
import { CLEANUP_STEPS, defaultStepsFor, runCleanup, type CleanupStepId } from '../lib/cleanup';
import type { DocType } from '../lib/types';
import Modal from './Modal';

interface CleanupModalProps {
  content: string;
  type: DocType;
  onApply: (content: string) => void;
  onClose: () => void;
}

export default function CleanupModal({ content, type, onApply, onClose }: CleanupModalProps) {
  const [selected, setSelected] = useState<CleanupStepId[]>(() => defaultStepsFor(type));
  const [summary, setSummary] = useState<string>('');

  const steps = useMemo(() => CLEANUP_STEPS.filter((step) => step.types.includes(type)), [type]);
  const result = useMemo(() => runCleanup(content, type, selected), [content, type, selected]);
  const changed = result !== content;

  useEffect(() => {
    if (!changed) {
      setSummary('No changes');
      return;
    }
    let cancelled = false;
    void import('../lib/diff').then(({ computeLineDiff }) => {
      if (cancelled) return;
      const diff = computeLineDiff(content, result);
      setSummary(`${diff.added} added · ${diff.removed} removed`);
    });
    return () => {
      cancelled = true;
    };
  }, [changed, content, result]);

  const toggle = (id: CleanupStepId) => {
    setSelected((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id],
    );
  };

  return (
    <Modal
      title="Clean AI output"
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" class="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            class="btn btn--primary"
            disabled={!changed}
            onClick={() => {
              onApply(result);
              onClose();
            }}
          >
            Apply changes
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {steps.map((step) => (
          <label key={step.id} class="field" style={{ justifyContent: 'flex-start', gap: '10px' }}>
            <input
              type="checkbox"
              checked={selected.includes(step.id)}
              onChange={() => toggle(step.id)}
            />
            <span class="field__label" style={{ fontWeight: 500 }}>
              {step.label}
              <span class="field__hint">{step.hint}</span>
            </span>
          </label>
        ))}
      </div>

      <div class="field__hint" style={{ fontSize: '12px' }}>
        {summary}
      </div>

      <div
        style={{
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)',
          background: 'var(--surface-sunken)',
          padding: '10px',
          maxHeight: '320px',
          overflow: 'auto',
          fontFamily: 'var(--font-mono)',
          fontSize: '12px',
          whiteSpace: 'pre-wrap',
        }}
      >
        {result.slice(0, 6000) || '(empty document)'}
        {result.length > 6000 ? '\n…' : ''}
      </div>
    </Modal>
  );
}
