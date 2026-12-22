import { useEffect, useRef, useState } from 'preact/hooks';
import type { DocumentRecord, ViewMode } from '../lib/types';
import Icon, { type IconName } from './Icon';
import Logo from './Logo';

interface ToolbarProps {
  doc: DocumentRecord;
  mode: ViewMode;
  isDesktop: boolean;
  onModeChange: (mode: ViewMode) => void;
  onRename: (name: string) => void;
  menuOpen: boolean;
  onMenuToggle: () => void;
}

const MODES: { id: ViewMode; label: string; icon: IconName; description: string }[] = [
  { id: 'source', label: 'Source', icon: 'code', description: 'Edit the raw Markdown or HTML' },
  { id: 'wysiwyg', label: 'Visual', icon: 'edit', description: 'Edit with formatting controls' },
  {
    id: 'split',
    label: 'Split',
    icon: 'split',
    description: 'See source and visual editing side by side',
  },
  { id: 'preview', label: 'Preview', icon: 'eye', description: 'Read the rendered document' },
];

export default function Toolbar(props: ToolbarProps) {
  const [draftName, setDraftName] = useState(props.doc.name);
  const cancelRename = useRef(false);

  useEffect(() => {
    setDraftName(props.doc.name);
  }, [props.doc.id, props.doc.name]);

  const documentType = props.doc.type === 'markdown' ? 'Markdown' : 'HTML';

  const nameInput = (
    <input
      class="doc-name"
      value={draftName}
      aria-label="Document name"
      title="Rename document"
      spellcheck={false}
      onInput={(event) => setDraftName(event.currentTarget.value)}
      onBlur={() => {
        const name = draftName.trim();
        if (!cancelRename.current && name && name !== props.doc.name) props.onRename(name);
        setDraftName(cancelRename.current || !name ? props.doc.name : name);
        cancelRename.current = false;
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          cancelRename.current = true;
          event.currentTarget.blur();
        } else if (event.key === 'Enter') {
          event.currentTarget.blur();
        }
      }}
    />
  );

  // Phones keep only the menu toggle, the document name and the view switcher;
  // every other action lives in the slide-in menu (see Workbench).
  if (!props.isDesktop) {
    return (
      <header class="toolbar toolbar--mobile">
        <button
          type="button"
          id="menu-toggle"
          class="btn btn--ghost btn--icon"
          aria-label="Menu"
          aria-expanded={props.menuOpen}
          aria-controls="mobile-menu"
          onClick={props.onMenuToggle}
        >
          <Icon name="menu" size={20} />
        </button>
        <Logo variant="mark" height={26} />
        {nameInput}
        <div class="segmented" role="group" aria-label="View mode">
          {MODES.filter((option) => option.id !== 'split').map((option) => (
            <button
              key={option.id}
              type="button"
              aria-label={option.label}
              aria-pressed={props.mode === option.id}
              onClick={() => props.onModeChange(option.id)}
            >
              <Icon name={option.icon} size={15} />
              <span class="segmented__label">{option.label}</span>
            </button>
          ))}
        </div>
      </header>
    );
  }

  return (
    <header class="toolbar">
      <div class="toolbar__identity">
        <div class="toolbar__brand">
          <Logo height={34} />
        </div>
        <div class="toolbar__doc">
          {nameInput}
          <span class="toolbar__type">{documentType}</span>
        </div>
      </div>

      <div class="toolbar__modes">
        <div class="segmented" role="group" aria-label="View mode">
          {MODES.map((option) => (
            <button
              key={option.id}
              type="button"
              data-tooltip={option.description}
              aria-pressed={props.mode === option.id}
              onClick={() => props.onModeChange(option.id)}
            >
              <Icon name={option.icon} size={15} />
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
