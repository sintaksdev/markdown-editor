import { createContext, type ComponentChildren } from 'preact';
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { DocumentRecord, DocType, ThemePreference } from '../lib/types';
import { MARKDOWN_HELP } from '../lib/markdownHelp';
import Icon, { type IconName } from './Icon';
import Logo from './Logo';

export type Section = 'files' | 'edit' | 'export' | 'help';
type Panel =
  | 'docs'
  | 'settings'
  | 'cleanup'
  | 'diff'
  | 'outline'
  | 'history'
  | 'help'
  | 'shortcuts'
  | 'privacy'
  | 'about'
  | 'open-url';

interface WorkbenchProps {
  doc: DocumentRecord;
  documents: DocumentRecord[];
  isDesktop: boolean;
  hasFileHandle: boolean;
  canInstall: boolean;
  theme: ThemePreference;
  menuOpen: boolean;
  onMenuClose: () => void;
  onNew: () => void;
  onOpen: () => void;
  onPasteAtCursor: (kind: 'rich' | 'plain') => void;
  onPasteNew: () => void;
  onToggleTheme: () => void;
  onDonate: () => void;
  onOpenPanel: (panel: Panel) => void;
  onSelectDocument: (id: string) => void;
  onNewHtml: () => void;
  onOpenWelcomeGuide: () => void;
  onInsertMedia: () => void;
  onTypeChange: (type: DocType) => void;
  onConvert: () => void;
  onCopy: (format: 'markdown' | 'rich' | 'plain') => void;
  onDownload: () => void;
  onExportHtml: () => void;
  onPrint: () => void;
  onSaveInPlace: () => void;
  onInstall: () => void;
  onInsertSnippet: (snippet: string) => void;
  /** Asks the sidebar to expand a section; `n` changes on every request. */
  sectionRequest: { section: Section; n: number } | null;
  children: ComponentChildren;
}

const SECTIONS: { id: Section; label: string; icon: IconName; hint: string }[] = [
  { id: 'files', label: 'Files', icon: 'documents', hint: 'Browse your local documents' },
  { id: 'edit', label: 'Edit', icon: 'edit', hint: 'Clean up, review, or convert this document' },
  { id: 'export', label: 'Export', icon: 'export', hint: 'Copy, print, or export this document' },
  { id: 'help', label: 'Help', icon: 'help', hint: 'Concise Markdown cheat sheet and shortcuts' },
];

/** Called after an action runs; the phone menu uses it to close itself. */
const AfterAction = createContext<() => void>(() => {});

function Action({
  icon,
  label,
  run,
  hint,
  keepOpen,
}: {
  icon: IconName;
  label: string;
  run: () => void;
  hint?: string;
  keepOpen?: boolean;
}) {
  const after = useContext(AfterAction);
  return (
    <button
      type="button"
      class="btn btn--ghost activity__action"
      data-tooltip={hint}
      onClick={() => {
        run();
        if (!keepOpen) after();
      }}
    >
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  );
}

interface SectionBodyProps {
  section: Section | null;
  props: WorkbenchProps;
  openInEditor: (action: () => void) => void;
}

function SectionBody({ section, props, openInEditor }: SectionBodyProps) {
  const recent = useMemo(
    () => [...props.documents].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6),
    [props.documents],
  );
  const otherType = props.doc.type === 'html' ? 'markdown' : 'html';
  const otherLabel = otherType === 'html' ? 'HTML' : 'Markdown';

  return (
    <>
      {section === 'files' ? (
        <>
          {props.isDesktop ? (
            <>
              <h3 class="activity__label">Document</h3>
              <Action
                icon="plus"
                label="New"
                run={props.onNew}
                hint="Start a blank Markdown document"
              />
              <Action
                icon="folder-open"
                label="Open"
                run={props.onOpen}
                hint="Open a Markdown or HTML file from this device"
              />
              <Action
                icon="link"
                label="Open from URL"
                run={() => props.onOpenPanel('open-url')}
                hint="Load a Markdown or HTML file from a web link"
              />
              <Action
                icon="paste"
                label="Paste at cursor"
                run={() => props.onPasteAtCursor('rich')}
                hint="Paste clipboard content into the document"
              />
              <Action
                icon="paste"
                label="Paste as plain text"
                run={() => props.onPasteAtCursor('plain')}
              />
              <Action icon="paste" label="Paste as new document" run={props.onPasteNew} />
            </>
          ) : null}
          <h3 class="activity__label">Recent documents</h3>
          {recent.map((doc) => (
            <button
              key={doc.id}
              type="button"
              class="btn btn--ghost activity__action activity__document"
              aria-current={doc.id === props.doc.id ? 'true' : undefined}
              data-tooltip={doc.name}
              onClick={() => openInEditor(() => props.onSelectDocument(doc.id))}
            >
              <Icon name={doc.type === 'html' ? 'code' : 'file'} />
              <span>{doc.name}</span>
            </button>
          ))}
          <h3 class="activity__label">Workspace</h3>
          <Action
            icon="documents"
            label="Manage documents"
            run={() => props.onOpenPanel('docs')}
            hint="Search, rename, duplicate, or delete local documents"
          />
          {!props.isDesktop ? (
            <Action
              icon="link"
              label="Open from URL"
              run={() => props.onOpenPanel('open-url')}
              hint="Load a Markdown or HTML file from a web link"
            />
          ) : null}
          <Action icon="plus" label="New HTML document" run={() => openInEditor(props.onNewHtml)} />
          <Action
            icon="help"
            label="Open welcome guide"
            run={() => openInEditor(props.onOpenWelcomeGuide)}
          />
          {props.canInstall ? (
            <Action icon="download" label="Install app" run={props.onInstall} />
          ) : null}
        </>
      ) : null}
      {section === 'edit' ? (
        <>
          <h3 class="activity__label">Clean &amp; review</h3>
          <Action
            icon="wand"
            label="Clean AI output"
            run={() => props.onOpenPanel('cleanup')}
            hint="Review cleanup suggestions before applying them"
          />
          {props.doc.originalContent ? (
            <Action
              icon="diff"
              label="Compare with original"
              run={() => props.onOpenPanel('diff')}
            />
          ) : null}
          <Action icon="outline" label="Outline" run={() => props.onOpenPanel('outline')} />
          {props.doc.type === 'markdown' ? (
            <Action
              icon="help"
              label="Markdown syntax help"
              run={() => props.onOpenPanel('help')}
              hint="Look up syntax or insert a snippet at the cursor"
            />
          ) : null}
          <Action icon="history" label="Version history" run={() => props.onOpenPanel('history')} />
          <h3 class="activity__label">Content &amp; format</h3>
          <Action icon="image" label="Insert image or media" run={props.onInsertMedia} />
          <Action
            icon="convert"
            label={`Convert to ${otherLabel}`}
            run={props.onConvert}
            hint="Rewrite the content in the other format"
          />
          <Action
            icon="code"
            label={`Treat source as ${otherLabel}`}
            run={() => props.onTypeChange(otherType)}
            hint="Change how the editor reads the source without rewriting it"
          />
        </>
      ) : null}
      {section === 'export' ? (
        <>
          <h3 class="activity__label">Clipboard</h3>
          <Action icon="copy" label="Copy as Markdown" run={() => props.onCopy('markdown')} />
          <Action icon="copy" label="Copy as rich HTML" run={() => props.onCopy('rich')} />
          <Action icon="copy" label="Copy as plain text" run={() => props.onCopy('plain')} />
          <h3 class="activity__label">Output</h3>
          <Action
            icon="download"
            label="Download copy"
            run={props.onDownload}
            hint="Save this document to your device as it is"
          />
          {props.doc.type === 'markdown' ? (
            <Action icon="export" label="Export standalone HTML" run={props.onExportHtml} />
          ) : null}
          <Action icon="printer" label="Print / Save as PDF" run={props.onPrint} />
          {'showSaveFilePicker' in window ? (
            <Action
              icon="download"
              label={props.hasFileHandle ? 'Save to linked file' : 'Save to a local file'}
              run={props.onSaveInPlace}
            />
          ) : null}
        </>
      ) : null}
      {section === 'help' ? (
        <>
          <h3 class="activity__label">Markdown cheat sheet</h3>
          <div class="cheat-sheet">
            {MARKDOWN_HELP.map((group) => (
              <div key={group.id} class="cheat-sheet__group">
                <div class="cheat-sheet__heading">{group.title}</div>
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    class="cheat-sheet__row"
                    title={`Insert ${item.label}`}
                    onClick={() => openInEditor(() => props.onInsertSnippet(item.insert))}
                  >
                    <span class="cheat-sheet__label">{item.label}</span>
                    <code class="cheat-sheet__syntax">{item.syntax}</code>
                  </button>
                ))}
              </div>
            ))}
          </div>
          <h3 class="activity__label">Reference</h3>
          <Action
            icon="search"
            label="Search & insert snippets"
            run={() => props.onOpenPanel('help')}
          />
          <Action
            icon="help"
            label="Keyboard shortcuts"
            run={() => props.onOpenPanel('shortcuts')}
          />
          <Action
            icon="file"
            label="Open welcome guide"
            run={() => openInEditor(props.onOpenWelcomeGuide)}
          />
          <Action
            icon="eye"
            label="Privacy and analytics"
            run={() => props.onOpenPanel('privacy')}
            hint="What is stored on this device and what is counted"
          />
          <Action
            icon="help"
            label="About & FAQ"
            run={() => props.onOpenPanel('about')}
            hint="About Markdown.ai.id, how-to guide, and common questions"
          />
          <a
            class="btn btn--ghost activity__action"
            href="https://github.com/sintaksdev/markdown-editor"
            target="_blank"
            rel="noopener noreferrer"
            data-tooltip="View source code on GitHub"
          >
            <Icon name="code" />
            <span>GitHub repository</span>
          </a>
        </>
      ) : null}
    </>
  );
}

export default function Workbench(props: WorkbenchProps) {
  const [section, setSection] = useState<Section | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const title = SECTIONS.find((item) => item.id === section)?.label;

  useLayoutEffect(() => {
    if (section) heading.current?.focus({ preventScroll: true });
  }, [section]);

  const close = () => {
    setSection(null);
    trigger.current?.focus();
  };

  const openInEditor = (action: () => void) => {
    action();
    if (!props.isDesktop) close();
  };

  const closeButton = useRef<HTMLButtonElement>(null);
  const [mobileSection, setMobileSection] = useState<Section | null>(null);

  useEffect(() => {
    const request = props.sectionRequest;
    if (!request) return;
    if (props.isDesktop) setSection(request.section);
    else setMobileSection(request.section);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.sectionRequest?.n]);

  useEffect(() => {
    if (props.isDesktop || !props.menuOpen) return;
    closeButton.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      props.onMenuClose();
      document.getElementById('menu-toggle')?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.isDesktop, props.menuOpen]);

  if (!props.isDesktop) {
    const done = () => props.onMenuClose();
    const settingsLabel = `Theme: ${props.theme}`;
    return (
      <div class="workbench">
        {props.menuOpen ? <div class="drawer-backdrop" role="presentation" onClick={done} /> : null}
        <aside id="mobile-menu" class="drawer" hidden={!props.menuOpen} aria-label="Menu">
          <div class="drawer__head">
            <Logo height={30} variant="full" />
            <button
              ref={closeButton}
              type="button"
              class="btn btn--ghost btn--icon"
              aria-label="Close menu"
              onClick={() => {
                done();
                document.getElementById('menu-toggle')?.focus();
              }}
            >
              <Icon name="close" />
            </button>
          </div>
          <AfterAction.Provider value={done}>
            <div class="drawer__body">
              <h3 class="activity__label">Document</h3>
              <Action icon="plus" label="New" run={props.onNew} />
              <Action icon="folder-open" label="Open" run={props.onOpen} />
              <Action
                icon="paste"
                label="Paste at cursor"
                run={() => props.onPasteAtCursor('rich')}
              />
              <Action
                icon="paste"
                label="Paste as plain text"
                run={() => props.onPasteAtCursor('plain')}
              />
              <Action icon="paste" label="Paste as new document" run={props.onPasteNew} />
              <div class="drawer__sep" />
              {SECTIONS.map((item) => {
                const expanded = mobileSection === item.id;
                return (
                  <div key={item.id} class="drawer__group">
                    <button
                      type="button"
                      class="btn btn--ghost activity__action drawer__toggle"
                      aria-expanded={expanded}
                      aria-controls={expanded ? 'activity-panel' : undefined}
                      onClick={() => setMobileSection(expanded ? null : item.id)}
                    >
                      <Icon name={item.icon} />
                      <span>{item.label}</span>
                      <Icon name="chevron-down" size={14} />
                    </button>
                    {expanded ? (
                      <div
                        id="activity-panel"
                        class="drawer__section"
                        role="region"
                        aria-label={item.label}
                      >
                        <SectionBody
                          section={item.id}
                          props={props}
                          openInEditor={(action) => action()}
                        />
                      </div>
                    ) : null}
                  </div>
                );
              })}
              <div class="drawer__sep" />
              <Action icon="settings" label="Settings" run={() => props.onOpenPanel('settings')} />
              <Action
                icon={props.theme === 'dark' ? 'moon' : props.theme === 'light' ? 'sun' : 'monitor'}
                label={settingsLabel}
                run={props.onToggleTheme}
                keepOpen
              />
              {props.canInstall ? (
                <Action icon="install" label="Install app" run={props.onInstall} />
              ) : null}
              <Action icon="heart" label="Support this project" run={props.onDonate} />
            </div>
          </AfterAction.Provider>
        </aside>
        {props.children}
      </div>
    );
  }

  return (
    <div class="workbench">
      <div
        class="workbench__activity"
        onKeyDown={(event) => {
          if (section && event.key === 'Escape' && !event.defaultPrevented) {
            event.preventDefault();
            close();
          }
        }}
      >
        <nav class="activity-rail" aria-label="Editor sections">
          {SECTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              class="btn btn--ghost activity-tab"
              aria-expanded={section === item.id}
              aria-controls="activity-panel"
              data-tooltip={item.hint}
              data-tooltip-side="rail"
              onClick={(event) => {
                trigger.current = event.currentTarget;
                if (section === item.id) close();
                else setSection(item.id);
              }}
            >
              <Icon name={item.icon} size={20} />
              {item.label}
            </button>
          ))}
          <span class="activity-rail__spacer" />
          <button
            type="button"
            class="btn btn--ghost activity-tab"
            aria-label="Support this project"
            data-tooltip="Support this project with a donation"
            data-tooltip-side="rail"
            onClick={props.onDonate}
          >
            <Icon name="heart" size={20} />
            Support
          </button>
          {props.canInstall ? (
            <button
              type="button"
              class="btn btn--ghost activity-tab"
              aria-label="Install app"
              data-tooltip="Install the editor as an app on this device"
              data-tooltip-side="rail"
              onClick={props.onInstall}
            >
              <Icon name="install" size={20} />
              Install
            </button>
          ) : null}
          <button
            type="button"
            class="btn btn--ghost activity-tab"
            aria-label="Switch light or dark theme"
            data-tooltip={`Switch light or dark theme (current: ${props.theme})`}
            data-tooltip-side="rail"
            onClick={props.onToggleTheme}
          >
            <Icon
              name={props.theme === 'dark' ? 'moon' : props.theme === 'light' ? 'sun' : 'monitor'}
              size={20}
            />
            Theme
          </button>
          <button
            type="button"
            class="btn btn--ghost activity-tab"
            aria-haspopup="dialog"
            data-tooltip="Change appearance and editor preferences"
            data-tooltip-side="rail"
            onClick={() => props.onOpenPanel('settings')}
          >
            <Icon name="settings" size={20} />
            Settings
          </button>
        </nav>
        <aside
          id="activity-panel"
          class="activity-panel"
          hidden={!section}
          aria-labelledby="activity-heading"
        >
          <div class="activity-panel__heading">
            <h2 id="activity-heading" ref={heading} tabIndex={-1}>
              {title}
            </h2>
            <button
              type="button"
              class="btn btn--ghost btn--icon"
              aria-label={`Close ${title ?? 'activity'} panel`}
              data-tooltip={`Close ${title ?? 'activity'} panel`}
              onClick={close}
            >
              <Icon name="close" />
            </button>
          </div>
          <div class="activity-panel__body" key={section}>
            <SectionBody section={section} props={props} openInEditor={openInEditor} />
          </div>
        </aside>
      </div>
      {props.children}
    </div>
  );
}
