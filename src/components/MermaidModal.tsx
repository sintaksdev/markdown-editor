import { useEffect, useState } from 'preact/hooks';
import { renderMermaidSvg } from '../lib/mermaid';
import Modal from './Modal';

export interface MermaidModalProps {
  initialCode?: string;
  editing?: boolean;
  onSave: (code: string) => void;
  onDelete?: () => void;
  onClose: () => void;
}

const TEMPLATES: { label: string; code: string }[] = [
  {
    label: 'Flowchart',
    code: 'flowchart LR\n    A[Start] --> B{Decision}\n    B -->|Yes| C[Done]\n    B -->|No| D[Retry]',
  },
  {
    label: 'Sequence',
    code: 'sequenceDiagram\n    participant U as User\n    participant A as App\n    U->>A: Save note\n    A-->>U: Stored locally',
  },
  {
    label: 'State',
    code: 'stateDiagram-v2\n    [*] --> Draft\n    Draft --> Review\n    Review --> Published\n    Published --> [*]',
  },
  {
    label: 'Pie',
    code: 'pie title Breakdown\n    "Docs" : 45\n    "Code" : 35\n    "Notes" : 20',
  },
];

export default function MermaidModal({
  initialCode = TEMPLATES[0]!.code,
  editing = false,
  onSave,
  onDelete,
  onClose,
}: MermaidModalProps) {
  const [code, setCode] = useState(initialCode);
  const [svg, setSvg] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      if (!code.trim()) {
        setSvg('');
        setError(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      void renderMermaidSvg(code).then((result) => {
        if (cancelled) return;
        setLoading(false);
        if ('error' in result) {
          setError(result.error);
          setSvg('');
        } else {
          setError(null);
          setSvg(result.svg);
        }
      });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [code]);

  const canSave = code.trim().length > 0;

  return (
    <Modal
      title={editing ? 'Edit Mermaid diagram' : 'Insert Mermaid diagram'}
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
              onSave(code.trimEnd());
              onClose();
            }}
          >
            {editing ? 'Save' : 'Insert'}
          </button>
        </>
      }
    >
      <div class="embed-modal__presets" aria-label="Diagram templates">
        {TEMPLATES.map((template) => (
          <button
            key={template.label}
            type="button"
            class="btn btn--ghost btn--sm"
            onClick={() => setCode(template.code)}
          >
            {template.label}
          </button>
        ))}
      </div>

      <label class="embed-modal__field">
        <span class="field__label">Mermaid definition</span>
        <textarea
          class="embed-modal__input"
          rows={7}
          spellcheck={false}
          value={code}
          placeholder="flowchart LR&#10;    A --> B"
          onInput={(event) => setCode(event.currentTarget.value)}
        />
      </label>

      <div class="embed-modal__preview" aria-live="polite">
        <span class="embed-modal__preview-label">Preview{loading ? '…' : ''}</span>
        {error ? (
          <p class="embed-modal__error">{error}</p>
        ) : svg ? (
          <div
            class="embed-modal__render embed-modal__render--mermaid"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <p class="pane__note" style={{ margin: 0, padding: 0 }}>
            Enter Mermaid syntax to preview your diagram.
          </p>
        )}
      </div>
    </Modal>
  );
}
