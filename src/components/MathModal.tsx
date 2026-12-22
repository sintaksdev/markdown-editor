import { useEffect, useState } from 'preact/hooks';
import { renderMathHtml } from '../lib/math';
import Modal from './Modal';

export interface MathModalProps {
  initialLatex?: string;
  initialDisplay?: boolean;
  editing?: boolean;
  onSave: (latex: string, display: boolean) => void;
  onDelete?: () => void;
  onClose: () => void;
}

const PRESETS: { label: string; latex: string; display: boolean }[] = [
  { label: 'Fraction', latex: '\\frac{a}{b}', display: false },
  { label: 'Integral', latex: '\\int_0^1 x^2\\,dx = \\frac{1}{3}', display: true },
  { label: 'Sum', latex: '\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}', display: true },
  { label: 'Quadratic', latex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}', display: true },
  {
    label: 'Matrix',
    latex: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}',
    display: true,
  },
];

export default function MathModal({
  initialLatex = 'E = mc^2',
  initialDisplay = true,
  editing = false,
  onSave,
  onDelete,
  onClose,
}: MathModalProps) {
  const [latex, setLatex] = useState(initialLatex);
  const [display, setDisplay] = useState(initialDisplay);
  const [previewHtml, setPreviewHtml] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      void renderMathHtml(latex, display).then((result) => {
        if (cancelled) return;
        if ('error' in result) {
          setError(result.error);
          setPreviewHtml('');
        } else {
          setError(null);
          setPreviewHtml(result.html);
        }
      });
    }, 120);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [latex, display]);

  const canSave = latex.trim().length > 0;

  return (
    <Modal
      title={editing ? 'Edit math (KaTeX)' : 'Insert math (KaTeX)'}
      onClose={onClose}
      wide
      footer={
        <>
          {editing && onDelete ? (
            <button
              type="button"
              class="btn btn--ghost"
              style={{ marginRight: 'auto', color: 'var(--danger)' }}
              onClick={() => {
                onDelete();
                onClose();
              }}
            >
              Delete
            </button>
          ) : null}
          <button type="button" class="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            class="btn btn--primary"
            disabled={!canSave}
            onClick={() => {
              if (!canSave) return;
              onSave(latex.trim(), display);
              onClose();
            }}
          >
            {editing ? 'Save' : 'Insert'}
          </button>
        </>
      }
    >
      <div class="embed-modal__row">
        <div class="segmented" role="group" aria-label="Math display mode">
          <button type="button" aria-pressed={display} onClick={() => setDisplay(true)}>
            Block ($$ … $$)
          </button>
          <button type="button" aria-pressed={!display} onClick={() => setDisplay(false)}>
            Inline ($ … $)
          </button>
        </div>
        <div class="embed-modal__presets" aria-label="Quick templates">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              class="btn btn--ghost btn--sm"
              onClick={() => {
                setLatex(preset.latex);
                setDisplay(preset.display);
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <label class="embed-modal__field">
        <span class="field__label">LaTeX expression</span>
        <textarea
          class="embed-modal__input"
          rows={display ? 4 : 2}
          spellcheck={false}
          value={latex}
          placeholder="e.g. \int_0^\infty e^{-x^2} dx = \frac{\sqrt{\pi}}{2}"
          onInput={(event) => setLatex(event.currentTarget.value)}
        />
      </label>

      <div class="embed-modal__preview" aria-live="polite">
        <span class="embed-modal__preview-label">Preview</span>
        {error ? (
          <p class="embed-modal__error">{error}</p>
        ) : previewHtml ? (
          <div
            class={
              display
                ? 'embed-modal__render embed-modal__render--math-block'
                : 'embed-modal__render embed-modal__render--math-inline'
            }
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        ) : (
          <p class="pane__note" style={{ margin: 0, padding: 0 }}>
            Type a LaTeX formula to preview it.
          </p>
        )}
      </div>
    </Modal>
  );
}
