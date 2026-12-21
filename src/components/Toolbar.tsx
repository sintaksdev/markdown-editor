import { useEffect, useRef, useState } from 'preact/hooks';
import type { DocumentRecord, DocType, ThemePreference, ViewMode } from '../lib/types';
import Icon from './Icon';
import { t } from '../lib/i18n';

interface ToolbarProps {
  doc: DocumentRecord;
  mode: ViewMode;
  isDesktop: boolean;
  theme: ThemePreference;
  onModeChange: (mode: ViewMode) => void;
  onRename: (name: string) => void;
  onTypeChange: (type: DocType) => void;
  onNew: () => void;
  onOpen: () => void;
  onPaste: () => void;
  onInsertMedia: () => void;
  onCopy: (mode: 'markdown' | 'rich' | 'plain') => void;
  onDownload: () => void;
  onExportHtml: () => void;
  onPrint: () => void;
  onSaveInPlace: () => void;
  onConvertToMarkdown: () => void;
  onConvertToHtml: () => void;
  onOpenPanel: (panel: 'docs' | 'settings' | 'cleanup' | 'diff' | 'outline' | 'history') => void;
  onToggleTheme: () => void;
  onInstall: () => void;
  canInstall: boolean;
  hasFileHandle: boolean;
}

const MODES: { id: ViewMode; label: string; mobileLabel: string }[] = [
  { id: 'split', label: 'Split', mobileLabel: 'Split' },
  { id: 'source', label: 'Source', mobileLabel: 'Source' },
  { id: 'wysiwyg', label: 'Rich', mobileLabel: 'Rich' },
  { id: 'preview', label: 'Preview', mobileLabel: 'Preview' },
];

export default function Toolbar(props: ToolbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [draftName, setDraftName] = useState(props.doc.name);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftName(props.doc.name);
  }, [props.doc.id, props.doc.name]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', escape);
    };
  }, [menuOpen]);

  const modes = props.isDesktop ? MODES : MODES.filter((mode) => mode.id !== 'split');

  const menuAction = (action: () => void) => {
    setMenuOpen(false);
    action();
  };

  return (
    <header class="toolbar">
      <a class="toolbar__brand" href="https://sintaks.dev" title="sintaks.dev">
        <Icon name="logo" size={26} />
        <span class="toolbar__name">
          Sintaks<span>.dev</span> Editor
        </span>
      </a>

      <div class="toolbar__doc">
        <input
          class="doc-name"
          value={draftName}
          aria-label="Document name"
          spellcheck={false}
          onInput={(event) => setDraftName((event.target as HTMLInputElement).value)}
          onBlur={() => {
            if (draftName.trim() && draftName !== props.doc.name) props.onRename(draftName.trim());
            else setDraftName(props.doc.name);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') (event.target as HTMLInputElement).blur();
          }}
        />
        <div class="segmented toolbar__group--desktop" role="group" aria-label="Document type">
          <button
            type="button"
            aria-pressed={props.doc.type === 'markdown'}
            onClick={() => props.onTypeChange('markdown')}
          >
            MD
          </button>
          <button
            type="button"
            aria-pressed={props.doc.type === 'html'}
            onClick={() => props.onTypeChange('html')}
          >
            HTML
          </button>
        </div>
      </div>

      <div class="toolbar__spacer" />

      {props.isDesktop ? (
        <div class="segmented toolbar__group--desktop" role="group" aria-label="View mode">
          {modes.map((mode) => (
            <button
              key={mode.id}
              type="button"
              aria-pressed={props.mode === mode.id}
              onClick={() => props.onModeChange(mode.id)}
            >
              {mode.label}
            </button>
          ))}
        </div>
      ) : null}

      <div class="toolbar__group">
        <button
          type="button"
          class="btn btn--ghost btn--icon toolbar__group--desktop"
          title={t('toolbar.new', 'New document')}
          aria-label={t('toolbar.new', 'New document')}
          onClick={props.onNew}
        >
          <Icon name="plus" />
        </button>
        <button
          type="button"
          class="btn btn--ghost btn--icon"
          title={t('toolbar.open', 'Open file')}
          aria-label={t('toolbar.open', 'Open file')}
          onClick={props.onOpen}
        >
          <Icon name="upload" />
        </button>
        <button
          type="button"
          class="btn btn--ghost btn--icon"
          title={t('toolbar.paste', 'Paste from clipboard')}
          aria-label={t('toolbar.paste', 'Paste from clipboard')}
          onClick={props.onPaste}
        >
          <Icon name="paste" />
        </button>
        <button
          type="button"
          class="btn btn--primary btn--sm"
          title={t('toolbar.download', 'Download file')}
          onClick={props.onDownload}
        >
          <Icon name="download" />
          <span class="toolbar__group--desktop">Download</span>
        </button>

        <button
          type="button"
          class="btn btn--ghost btn--icon"
          title={`Theme: ${props.theme} (click to switch)`}
          aria-label="Switch light or dark theme"
          onClick={props.onToggleTheme}
        >
          <Icon name={props.theme === 'dark' ? 'moon' : props.theme === 'light' ? 'sun' : 'monitor'} />
        </button>

        <div class="menu-wrap" ref={menuRef}>
          <button
            type="button"
            class="btn btn--ghost btn--icon"
            aria-label="More actions"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Icon name="menu" />
          </button>
          {menuOpen ? (
            <div class="menu" role="menu">
              <span class="menu__label">Document</span>
              <button type="button" onClick={() => menuAction(props.onNew)}>
                New document <kbd>⌘N</kbd>
              </button>
              <button type="button" onClick={() => menuAction(props.onOpen)}>
                Open file <kbd>⌘O</kbd>
              </button>
              <button type="button" onClick={() => menuAction(props.onPaste)}>
                Paste from clipboard
              </button>
              <button type="button" onClick={() => menuAction(props.onInsertMedia)}>
                Insert image or media
              </button>
              <button type="button" onClick={() => menuAction(props.onDownload)}>
                Download {props.doc.type === 'markdown' ? '.md' : '.html'}
              </button>
              <button type="button" onClick={() => menuAction(() => props.onCopy('markdown'))}>
                Copy as Markdown
              </button>
              <button type="button" onClick={() => menuAction(() => props.onCopy('rich'))}>
                Copy as rich HTML
              </button>
              <button type="button" onClick={() => menuAction(() => props.onCopy('plain'))}>
                Copy as plain text
              </button>
              <button type="button" onClick={() => menuAction(props.onExportHtml)}>
                Export standalone HTML
              </button>
              <button type="button" onClick={() => menuAction(props.onPrint)}>
                Export to PDF (print)
              </button>
              <button
                type="button"
                onClick={() => menuAction(props.onSaveInPlace)}
                disabled={!('showSaveFilePicker' in window)}
              >
                Save in place <kbd>⌘S</kbd>
                {props.hasFileHandle ? <Icon name="check" size={14} /> : null}
              </button>

              <span class="menu__sep" />
              <span class="menu__label">Document type</span>
              <button type="button" onClick={() => menuAction(() => props.onTypeChange('markdown'))}>
                Markdown
                {props.doc.type === 'markdown' ? <Icon name="check" size={14} /> : null}
              </button>
              <button type="button" onClick={() => menuAction(() => props.onTypeChange('html'))}>
                HTML
                {props.doc.type === 'html' ? <Icon name="check" size={14} /> : null}
              </button>

              <span class="menu__sep" />
              <span class="menu__label">Tools</span>
              <button type="button" onClick={() => menuAction(() => props.onOpenPanel('cleanup'))}>
                Clean AI output
              </button>
              <button
                type="button"
                onClick={() => menuAction(() => props.onOpenPanel('diff'))}
                disabled={!props.doc.originalContent}
              >
                Diff vs original
              </button>
              <button type="button" onClick={() => menuAction(() => props.onOpenPanel('outline'))}>
                Outline
              </button>
              <button type="button" onClick={() => menuAction(() => props.onOpenPanel('history'))}>
                Version history
              </button>
              {props.doc.type === 'html' ? (
                <button type="button" onClick={() => menuAction(props.onConvertToMarkdown)}>
                  Convert HTML to Markdown
                </button>
              ) : (
                <button type="button" onClick={() => menuAction(props.onConvertToHtml)}>
                  Convert Markdown to HTML
                </button>
              )}

              <span class="menu__sep" />
              <button type="button" onClick={() => menuAction(() => props.onOpenPanel('docs'))}>
                All documents
              </button>
              <button type="button" onClick={() => menuAction(() => props.onOpenPanel('settings'))}>
                Settings
              </button>
              <button type="button" onClick={() => menuAction(props.onToggleTheme)}>
                Theme: {props.theme}
                <Icon name={props.theme === 'dark' ? 'moon' : props.theme === 'light' ? 'sun' : 'monitor'} size={14} />
              </button>
              {props.canInstall ? (
                <button type="button" onClick={() => menuAction(props.onInstall)}>
                  Install app
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
