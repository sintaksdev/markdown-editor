import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { DocumentRecord, DocType } from '../lib/types';
import Icon, { type IconName } from './Icon';

type Section = 'files' | 'edit' | 'export';
type Panel = 'docs' | 'settings' | 'cleanup' | 'diff' | 'outline' | 'history' | 'help';

interface WorkbenchProps {
  doc: DocumentRecord;
  documents: DocumentRecord[];
  isDesktop: boolean;
  hasFileHandle: boolean;
  canInstall: boolean;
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
  children: ComponentChildren;
}

const SECTIONS: { id: Section; label: string; icon: IconName; hint: string }[] = [
  { id: 'files', label: 'Files', icon: 'documents', hint: 'Browse your local documents' },
  { id: 'edit', label: 'Edit', icon: 'edit', hint: 'Clean up, review, or convert this document' },
  { id: 'export', label: 'Export', icon: 'export', hint: 'Copy, print, or export this document' },
];

function Action({
  icon,
  label,
  run,
  hint,
}: {
  icon: IconName;
  label: string;
  run: () => void;
  hint?: string;
}) {
  return (
    <button type="button" class="btn btn--ghost activity__action" data-tooltip={hint} onClick={run}>
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  );
}

export default function Workbench(props: WorkbenchProps) {
  const [section, setSection] = useState<Section | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const recent = useMemo(
    () => [...props.documents].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6),
    [props.documents],
  );
  const title = SECTIONS.find((item) => item.id === section)?.label;
  const otherType = props.doc.type === 'html' ? 'markdown' : 'html';
  const otherLabel = otherType === 'html' ? 'HTML' : 'Markdown';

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
          <button
            type="button"
            class="btn btn--ghost activity-tab activity-tab--settings"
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
            {section === 'files' ? (
              <>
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
                <Action
                  icon="plus"
                  label="New HTML document"
                  run={() => openInEditor(props.onNewHtml)}
                />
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
                <Action
                  icon="history"
                  label="Version history"
                  run={() => props.onOpenPanel('history')}
                />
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
          </div>
        </aside>
      </div>
      {props.children}
    </div>
  );
}
