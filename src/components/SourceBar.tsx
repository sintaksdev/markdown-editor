import Icon, { type IconName } from './Icon';

interface SourceBarProps {
  markdown: boolean;
  onCommand: (command: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onFind: () => void;
  onHelp: () => void;
  onInsertMath?: () => void;
  onInsertMermaid?: () => void;
}

interface ButtonSpec {
  command: string;
  label: string;
  icon: IconName;
}

const FORMATTING: ButtonSpec[] = [
  { command: 'bold', label: 'Bold', icon: 'bold' },
  { command: 'italic', label: 'Italic', icon: 'italic' },
  { command: 'strike', label: 'Strikethrough', icon: 'strike' },
  { command: 'code', label: 'Inline code', icon: 'code' },
  { command: 'link', label: 'Insert link', icon: 'link' },
];

/**
 * The source pane's action row. It mirrors the visual pane's format bar so the
 * two editors start at the same height in split view.
 */
export default function SourceBar({
  markdown,
  onCommand,
  onUndo,
  onRedo,
  onFind,
  onHelp,
  onInsertMath,
  onInsertMermaid,
}: SourceBarProps) {
  return (
    <div
      class="formatbar"
      role="group"
      aria-label={markdown ? 'Markdown formatting' : 'Source actions'}
    >
      <button
        type="button"
        class="btn btn--ghost"
        data-tooltip="Undo"
        aria-label="Undo"
        onMouseDown={(event) => event.preventDefault()}
        onClick={onUndo}
      >
        <Icon name="undo" />
      </button>
      <button
        type="button"
        class="btn btn--ghost"
        data-tooltip="Redo"
        aria-label="Redo"
        onMouseDown={(event) => event.preventDefault()}
        onClick={onRedo}
      >
        <Icon name="redo" />
      </button>
      <span class="formatbar__sep" />
      {markdown ? (
        <>
          {FORMATTING.map((spec) => (
            <button
              key={spec.command}
              type="button"
              class="btn btn--ghost"
              data-tooltip={spec.label}
              aria-label={spec.label}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onCommand(spec.command)}
            >
              <Icon name={spec.icon} />
            </button>
          ))}
          {onInsertMath ? (
            <button
              type="button"
              class="btn btn--ghost"
              data-tooltip="Insert math (KaTeX)"
              aria-label="Insert math (KaTeX)"
              onMouseDown={(event) => event.preventDefault()}
              onClick={onInsertMath}
            >
              <Icon name="math" />
            </button>
          ) : null}
          {onInsertMermaid ? (
            <button
              type="button"
              class="btn btn--ghost"
              data-tooltip="Insert Mermaid diagram"
              aria-label="Insert Mermaid diagram"
              onMouseDown={(event) => event.preventDefault()}
              onClick={onInsertMermaid}
            >
              <Icon name="diagram" />
            </button>
          ) : null}
          <span class="formatbar__sep" />
        </>
      ) : null}
      <button
        type="button"
        class="btn btn--ghost"
        data-tooltip="Search or replace text in the source"
        aria-label="Find & replace"
        onMouseDown={(event) => event.preventDefault()}
        onClick={onFind}
      >
        <Icon name="search" />
      </button>
      {markdown ? (
        <button
          type="button"
          class="btn btn--ghost"
          data-tooltip="Markdown syntax reference and snippets"
          aria-label="Syntax help"
          onMouseDown={(event) => event.preventDefault()}
          onClick={onHelp}
        >
          <Icon name="help" />
        </button>
      ) : null}
    </div>
  );
}
