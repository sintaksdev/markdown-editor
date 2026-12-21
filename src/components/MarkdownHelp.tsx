import { useState } from 'preact/hooks';
import { searchSnippets } from '../lib/markdownHelp';
import Modal from './Modal';
import Icon from './Icon';

interface MarkdownHelpProps {
  onInsert: (snippet: string) => void;
  onClose: () => void;
}

export default function MarkdownHelp({ onInsert, onClose }: MarkdownHelpProps) {
  const [query, setQuery] = useState('');
  const groups = searchSnippets(query);

  return (
    <Modal
      title="Markdown help"
      onClose={onClose}
      wide
      footer={
        <button type="button" class="btn" onClick={onClose}>
          Close
        </button>
      }
    >
      <p class="pane__note" style={{ margin: 0 }}>
        Insert a snippet at the cursor in Source, or at the end of the document when Source is
        closed. Syntax also works when you type it directly.
      </p>
      <input
        class="doc-list__search"
        type="search"
        placeholder="Find syntax"
        aria-label="Find Markdown syntax"
        value={query}
        onInput={(event) => setQuery(event.currentTarget.value)}
      />
      {groups.length === 0 ? <p class="pane__note">No syntax matches "{query.trim()}".</p> : null}
      {groups.map((group) => (
        <section key={group.id} class="md-help__group" aria-labelledby={`md-help-${group.id}`}>
          <h3 id={`md-help-${group.id}`} class="activity__label">
            {group.title}
          </h3>
          {group.items.map((snippet) => (
            <div key={snippet.id} class="md-help__row">
              <div class="md-help__text">
                <span class="md-help__label">{snippet.label}</span>
                <code class="md-help__syntax">{snippet.syntax}</code>
              </div>
              <button
                type="button"
                class="btn btn--ghost btn--sm"
                aria-label={`Insert ${snippet.label}`}
                onClick={() => {
                  onInsert(snippet.insert);
                  onClose();
                }}
              >
                <Icon name="plus" size={14} />
                Insert
              </button>
            </div>
          ))}
        </section>
      ))}
    </Modal>
  );
}
