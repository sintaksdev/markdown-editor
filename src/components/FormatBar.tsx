import Icon, { type IconName } from './Icon';

export interface FormatBarProps {
  isActive: (command: string, value?: string) => boolean;
  onCommand: (command: string, value?: string) => void;
  showFind?: boolean;
  disabled?: boolean;
}

interface ButtonSpec {
  command: string;
  value?: string;
  label: string;
  icon?: IconName;
  text?: string;
}

const GROUP_HEADINGS: ButtonSpec[] = [
  { command: 'h1', label: 'Heading 1', text: 'H1' },
  { command: 'h2', label: 'Heading 2', text: 'H2' },
  { command: 'h3', label: 'Heading 3', text: 'H3' },
];

const GROUP_INLINE: ButtonSpec[] = [
  { command: 'bold', label: 'Bold', icon: 'bold' },
  { command: 'italic', label: 'Italic', icon: 'italic' },
  { command: 'underline', label: 'Underline', icon: 'underline' },
  { command: 'strike', label: 'Strikethrough', icon: 'strike' },
  { command: 'code', label: 'Inline code', icon: 'code' },
];

const GROUP_BLOCKS: ButtonSpec[] = [
  { command: 'bullet', label: 'Bullet list', icon: 'bullet' },
  { command: 'ordered', label: 'Numbered list', icon: 'ordered' },
  { command: 'task', label: 'Task list', icon: 'task' },
  { command: 'quote', label: 'Blockquote', icon: 'quote' },
  { command: 'codeblock', label: 'Code block', icon: 'codeblock' },
  { command: 'table', label: 'Insert table', icon: 'table' },
  { command: 'rule', label: 'Horizontal rule', icon: 'rule' },
];

const GROUP_MISC: ButtonSpec[] = [
  { command: 'image', label: 'Insert image or media', icon: 'image' },
  { command: 'link', label: 'Link', icon: 'link' },
  { command: 'undo', label: 'Undo', icon: 'undo' },
  { command: 'redo', label: 'Redo', icon: 'redo' },
];

export default function FormatBar({
  isActive,
  onCommand,
  showFind = false,
  disabled = false,
}: FormatBarProps) {
  const renderButton = (spec: ButtonSpec) => {
    const active = spec.command === 'h1' || spec.command === 'h2' || spec.command === 'h3'
      ? isActive('heading', spec.command)
      : isActive(spec.command);

    return (
      <button
        key={spec.command}
        type="button"
        class="btn btn--ghost"
        title={spec.label}
        aria-label={spec.label}
        aria-pressed={active}
        disabled={disabled}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onCommand(spec.command, spec.value)}
      >
        {spec.text ? <span style={{ fontSize: '11px', fontWeight: 700 }}>{spec.text}</span> : spec.icon ? <Icon name={spec.icon} /> : null}
      </button>
    );
  };

  return (
    <div class="formatbar" role="toolbar" aria-label="Formatting">
      {GROUP_HEADINGS.map(renderButton)}
      <span class="formatbar__sep" />
      {GROUP_INLINE.map(renderButton)}
      <span class="formatbar__sep" />
      {GROUP_BLOCKS.map(renderButton)}
      <span class="formatbar__sep" />
      {GROUP_MISC.map(renderButton)}
      {showFind ? (
        <>
          <span class="formatbar__sep" />
          <button
            type="button"
            class="btn btn--ghost"
            title="Find and replace"
            aria-label="Find and replace"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onCommand('find')}
          >
            <Icon name="search" />
          </button>
        </>
      ) : null}
    </div>
  );
}
