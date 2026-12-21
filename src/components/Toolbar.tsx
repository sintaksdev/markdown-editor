import { useEffect, useRef, useState } from 'preact/hooks';
import type { DocumentRecord, ThemePreference, ViewMode } from '../lib/types';
import Icon, { type IconName } from './Icon';
import LogoMark from './LogoMark';

interface ToolbarProps {
  doc: DocumentRecord;
  mode: ViewMode;
  isDesktop: boolean;
  theme: ThemePreference;
  onModeChange: (mode: ViewMode) => void;
  onRename: (name: string) => void;
  onNew: () => void;
  onOpen: () => void;
  onPaste: () => void;
  onDownload: () => void;
  onExportHtml: () => void;
  onPrint: () => void;
  onToggleTheme: () => void;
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
  const [exportOpen, setExportOpen] = useState(false);
  const cancelRename = useRef(false);
  const exportWrap = useRef<HTMLDivElement>(null);
  const exportTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!exportOpen) return;
    const outside = (event: PointerEvent) => {
      if (!exportWrap.current?.contains(event.target as Node)) setExportOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [exportOpen]);

  const exportAction = (action: () => void) => {
    setExportOpen(false);
    exportTrigger.current?.focus();
    action();
  };

  useEffect(() => {
    setDraftName(props.doc.name);
  }, [props.doc.id, props.doc.name]);

  const documentType = props.doc.type === 'markdown' ? 'Markdown' : 'HTML';
  const extension = props.doc.type === 'markdown' ? '.md' : '.html';

  return (
    <header class="toolbar">
      <div class="toolbar__identity">
        <div class="toolbar__brand" role="img" aria-label="Sintaks.dev Editor">
          <LogoMark size={28} />
          <span class="toolbar__lockup">
            <span class="toolbar__wordmark">
              Sintaks<span class="toolbar__wordmark-accent">.dev</span>
            </span>
            <span class="toolbar__product">editor</span>
          </span>
        </div>
        <label class="toolbar__doc">
          <Icon name="edit" size={14} />
          <input
            class="doc-name"
            value={draftName}
            aria-label="Document name"
            title={props.doc.name}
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
        </label>
        <span class="toolbar__type">{documentType}</span>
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
      </div>

      <div class="toolbar__controls">
        <div class="toolbar__actions" role="group" aria-label="Document actions">
          <button
            type="button"
            class="btn btn--ghost"
            data-tooltip="Start a blank Markdown document"
            onClick={props.onNew}
          >
            <Icon name="plus" /> New
          </button>
          <button
            type="button"
            class="btn btn--ghost"
            data-tooltip="Open a Markdown or HTML file from this device"
            onClick={props.onOpen}
          >
            <Icon name="folder-open" /> Open
          </button>
          <button
            type="button"
            class="btn btn--ghost"
            data-tooltip="Create a new document from clipboard text"
            onClick={props.onPaste}
          >
            <Icon name="paste" /> Paste
          </button>
          <div
            class="menu-wrap"
            ref={exportWrap}
            onBlur={(event) => {
              if (
                event.relatedTarget instanceof Node &&
                !event.currentTarget.contains(event.relatedTarget)
              ) {
                setExportOpen(false);
              }
            }}
            onKeyDown={(event) => {
              if (exportOpen && event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                setExportOpen(false);
                exportTrigger.current?.focus();
              }
            }}
          >
            <button
              type="button"
              class="btn btn--primary"
              ref={exportTrigger}
              aria-expanded={exportOpen}
              aria-controls={exportOpen ? 'export-options' : undefined}
              data-tooltip="Save a copy or export this document in another format"
              onClick={() => setExportOpen((open) => !open)}
            >
              <Icon name="export" /> Export file <Icon name="chevron-down" />
            </button>
            {exportOpen ? (
              <div
                class="menu export-menu"
                id="export-options"
                role="group"
                aria-label="Export options"
              >
                <div class="menu__label">Save to device</div>
                <button type="button" onClick={() => exportAction(props.onDownload)}>
                  Download copy ({extension})
                </button>
                {props.doc.type === 'markdown' ? (
                  <button type="button" onClick={() => exportAction(props.onExportHtml)}>
                    Standalone HTML with styles
                  </button>
                ) : null}
                <button type="button" onClick={() => exportAction(props.onPrint)}>
                  Print / Save as PDF
                </button>
              </div>
            ) : null}
          </div>
        </div>
        <div class="toolbar__modes">
          <div class="segmented" role="group" aria-label="View mode">
            {MODES.filter((option) => props.isDesktop || option.id !== 'split').map((option) => (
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
    </header>
  );
}
