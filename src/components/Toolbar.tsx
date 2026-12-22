import { useEffect, useRef, useState } from 'preact/hooks';
import type { DocumentRecord, ThemePreference, ViewMode } from '../lib/types';
import Icon, { type IconName } from './Icon';
import Logo from './Logo';
import ToolbarMenu from './ToolbarMenu';

interface ToolbarProps {
  doc: DocumentRecord;
  mode: ViewMode;
  isDesktop: boolean;
  theme: ThemePreference;
  canEdit: boolean;
  canInstall: boolean;
  onModeChange: (mode: ViewMode) => void;
  onRename: (name: string) => void;
  onNew: () => void;
  onOpen: () => void;
  onPasteAtCursor: (kind: 'rich' | 'plain') => void;
  onPasteNew: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onDownload: () => void;
  onExportHtml: () => void;
  onPrint: () => void;
  exportOpen: boolean;
  onExportOpenChange: (open: boolean) => void;
  onToggleTheme: () => void;
  onInstall: () => void;
  onDonate: () => void;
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
  const [pasteOpen, setPasteOpen] = useState(false);
  const cancelRename = useRef(false);

  useEffect(() => {
    setDraftName(props.doc.name);
  }, [props.doc.id, props.doc.name]);

  const documentType = props.doc.type === 'markdown' ? 'Markdown' : 'HTML';
  const extension = props.doc.type === 'markdown' ? '.md' : '.html';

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

      <div class="toolbar__controls">
        <div class="toolbar__actions" role="group" aria-label="Document actions">
          <button
            type="button"
            class="btn btn--ghost"
            data-tooltip="Start a blank Markdown document"
            aria-label="New"
            onClick={props.onNew}
          >
            <Icon name="plus" /> <span class="btn__label">New</span>
          </button>
          <button
            type="button"
            class="btn btn--ghost"
            data-tooltip="Open a Markdown or HTML file from this device"
            aria-label="Open"
            onClick={props.onOpen}
          >
            <Icon name="folder-open" /> <span class="btn__label">Open</span>
          </button>
          <ToolbarMenu
            id="paste-options"
            label="Paste"
            menuLabel="Paste options"
            icon="paste"
            tooltip="Paste clipboard content into the document"
            open={pasteOpen}
            onOpenChange={setPasteOpen}
          >
            {(close) => (
              <>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    props.onPasteAtCursor('rich');
                  }}
                >
                  Paste at cursor
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    props.onPasteAtCursor('plain');
                  }}
                >
                  Paste as plain text
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    props.onPasteNew();
                  }}
                >
                  Paste as new document
                </button>
              </>
            )}
          </ToolbarMenu>
          <ToolbarMenu
            id="export-options"
            label="Export"
            ariaLabel="Export file"
            menuLabel="Export options"
            icon="export"
            tooltip="Save a copy or export this document in another format"
            open={props.exportOpen}
            onOpenChange={props.onExportOpenChange}
          >
            {(close) => (
              <>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    props.onDownload();
                  }}
                >
                  Download copy ({extension})
                </button>
                {props.doc.type === 'markdown' ? (
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      props.onExportHtml();
                    }}
                  >
                    Standalone HTML with styles
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    close();
                    props.onPrint();
                  }}
                >
                  Print / Save as PDF
                </button>
              </>
            )}
          </ToolbarMenu>
        </div>

        <span class="toolbar__divider" aria-hidden="true" />
        <div class="toolbar__history" role="group" aria-label="History">
          <button
            type="button"
            class="btn btn--ghost btn--icon"
            data-tooltip="Undo"
            aria-label="Undo"
            disabled={!props.canEdit}
            onMouseDown={(event) => event.preventDefault()}
            onClick={props.onUndo}
          >
            <Icon name="undo" />
          </button>
          <button
            type="button"
            class="btn btn--ghost btn--icon"
            data-tooltip="Redo"
            aria-label="Redo"
            disabled={!props.canEdit}
            onMouseDown={(event) => event.preventDefault()}
            onClick={props.onRedo}
          >
            <Icon name="redo" />
          </button>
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
      </div>

      <button
        type="button"
        class="btn btn--ghost btn--icon toolbar__donate"
        data-tooltip="Support this project with a donation"
        aria-label="Support this project"
        onClick={props.onDonate}
      >
        <Icon name="heart" />
      </button>
      {props.canInstall ? (
        <button
          type="button"
          class="btn btn--ghost btn--icon toolbar__install"
          data-tooltip="Install the editor as an app on this device"
          aria-label="Install app"
          onClick={props.onInstall}
        >
          <Icon name="install" />
        </button>
      ) : null}
      <button
        type="button"
        class="btn btn--ghost btn--icon toolbar__theme"
        data-tooltip={`Switch light or dark theme (current: ${props.theme})`}
        aria-label="Switch light or dark theme"
        onClick={props.onToggleTheme}
      >
        <Icon
          name={props.theme === 'dark' ? 'moon' : props.theme === 'light' ? 'sun' : 'monitor'}
        />
      </button>
    </header>
  );
}
