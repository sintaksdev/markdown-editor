import { useMemo, useState } from 'preact/hooks';
import type { DocumentRecord } from '../lib/types';
import Modal from './Modal';
import Icon from './Icon';

interface DocSwitcherProps {
  documents: DocumentRecord[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: (type: DocumentRecord['type']) => void;
  onOpenWelcomeGuide: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onClose: () => void;
}

const formatWhen = (timestamp: number): string => {
  const diff = Date.now() - timestamp;
  if (diff < 60_000) return 'just now';
  if (diff < 3_600_000) return `${Math.round(diff / 60_000)} min ago`;
  if (diff < 86_400_000) return `${Math.round(diff / 3_600_000)} h ago`;
  return new Date(timestamp).toLocaleDateString();
};

export default function DocSwitcher(props: DocSwitcherProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const sorted = [...props.documents].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!needle) return sorted;
    return sorted.filter((doc) => doc.name.toLowerCase().includes(needle));
  }, [props.documents, query]);

  return (
    <Modal
      title="Documents"
      onClose={props.onClose}
      footer={
        <>
          <button type="button" class="btn btn--ghost" onClick={props.onOpenWelcomeGuide}>
            Open welcome guide
          </button>
          <button type="button" class="btn btn--primary" onClick={() => props.onNew('markdown')}>
            New Markdown
          </button>
          <button type="button" class="btn" onClick={() => props.onNew('html')}>
            New HTML
          </button>
        </>
      }
    >
      <input
        class="doc-list__search"
        type="search"
        placeholder="Search documents"
        value={query}
        aria-label="Search documents"
        onInput={(event) => setQuery((event.target as HTMLInputElement).value)}
      />
      <div class="doc-list">
        {filtered.length === 0 ? <p class="pane__note">No documents match.</p> : null}
        {filtered.map((doc) => (
          <div key={doc.id} class="doc-item" aria-current={doc.id === props.activeId}>
            <button
              type="button"
              class="doc-item__main"
              style={{ border: 0, background: 'transparent', textAlign: 'left', padding: 0, cursor: 'pointer' }}
              onClick={() => {
                props.onSelect(doc.id);
                props.onClose();
              }}
            >
              <div class="doc-item__name">{doc.name}</div>
              <div class="doc-item__meta">
                {doc.type === 'markdown' ? 'Markdown' : 'HTML'} · {formatWhen(doc.updatedAt)} ·{' '}
                {doc.content.length.toLocaleString('en-US')} chars
              </div>
            </button>
            <div class="doc-item__actions">
              <button
                type="button"
                class="btn btn--ghost btn--icon btn--sm"
                data-tooltip="Rename document"
                aria-label={`Rename ${doc.name}`}
                onClick={() => {
                  const next = window.prompt('Document name', doc.name);
                  if (next?.trim()) props.onRename(doc.id, next.trim());
                }}
              >
                <Icon name="edit" size={14} />
              </button>
              <button
                type="button"
                class="btn btn--ghost btn--icon btn--sm"
                data-tooltip="Duplicate document"
                aria-label={`Duplicate ${doc.name}`}
                onClick={() => props.onDuplicate(doc.id)}
              >
                <Icon name="duplicate" size={14} />
              </button>
              <button
                type="button"
                class="btn btn--ghost btn--icon btn--sm"
                data-tooltip="Delete document"
                aria-label={`Delete ${doc.name}`}
                onClick={() => {
                  if (window.confirm(`Delete "${doc.name}"? This cannot be undone.`)) {
                    props.onDelete(doc.id);
                  }
                }}
              >
                <Icon name="trash" size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
