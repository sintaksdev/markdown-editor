import { useState } from 'preact/hooks';
import { searchSnippets } from '../lib/markdownHelp';
import { searchFaqs } from '../lib/aboutContent';
import Modal from './Modal';
import Icon from './Icon';

type HelpTab = 'syntax' | 'faq';

interface MarkdownHelpProps {
  onInsert: (snippet: string) => void;
  onOpenShortcuts?: () => void;
  onOpenPrivacy?: () => void;
  onOpenAbout?: () => void;
  onClose: () => void;
}

export default function MarkdownHelp({
  onInsert,
  onOpenShortcuts,
  onOpenPrivacy,
  onOpenAbout,
  onClose,
}: MarkdownHelpProps) {
  const [tab, setTab] = useState<HelpTab>('syntax');
  const [query, setQuery] = useState('');
  const groups = searchSnippets(query);
  const faqs = searchFaqs(query);

  return (
    <Modal
      title="Help"
      onClose={onClose}
      wide
      footer={
        <>
          <div class="help-modal__links">
            {onOpenShortcuts ? (
              <button type="button" class="btn btn--ghost btn--sm" onClick={onOpenShortcuts}>
                Shortcuts
              </button>
            ) : null}
            {onOpenPrivacy ? (
              <button type="button" class="btn btn--ghost btn--sm" onClick={onOpenPrivacy}>
                Privacy
              </button>
            ) : null}
            {onOpenAbout ? (
              <button type="button" class="btn btn--ghost btn--sm" onClick={onOpenAbout}>
                About
              </button>
            ) : null}
            <a
              class="btn btn--ghost btn--sm"
              href="https://github.com/sintaksdev/markdown-editor"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
          </div>
          <button type="button" class="btn" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <div class="segmented" role="tablist" aria-label="Help sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'syntax'}
          onClick={() => setTab('syntax')}
        >
          Markdown syntax
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'faq'}
          onClick={() => setTab('faq')}
        >
          FAQ
        </button>
      </div>

      <input
        class="doc-list__search"
        type="search"
        placeholder={tab === 'syntax' ? 'Filter Markdown syntax…' : 'Filter FAQ…'}
        aria-label={tab === 'syntax' ? 'Find Markdown syntax' : 'Filter FAQ'}
        value={query}
        onInput={(event) => setQuery(event.currentTarget.value)}
      />

      {tab === 'syntax' ? (
        <>
          <p class="pane__note" style={{ margin: 0 }}>
            Insert a snippet at the cursor in Source, or at the end of the document when Source is
            closed. Syntax also works when you type it directly.
          </p>
          {groups.length === 0 ? (
            <p class="pane__note">No syntax matches "{query.trim()}".</p>
          ) : null}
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
        </>
      ) : (
        <div class="privacy help-modal__faq">
          {faqs.length === 0 ? <p class="pane__note">No FAQ matches "{query.trim()}".</p> : null}
          {faqs.map((item) => (
            <section key={item.question} class="help-modal__faq-item">
              <h3>{item.question}</h3>
              <p>{item.answer}</p>
            </section>
          ))}
        </div>
      )}
    </Modal>
  );
}
