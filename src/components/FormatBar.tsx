import Icon, { type IconName } from './Icon';

export interface FormatBarProps {
  isActive: (command: string, value?: string) => boolean;
  onCommand: (command: string, value?: string) => void;
  html?: boolean;
}

interface ButtonSpec {
  command: string;
  value?: string;
  label: string;
  icon?: IconName;
  text?: string;
}

const GROUP_HISTORY: ButtonSpec[] = [
  { command: 'undo', label: 'Undo', icon: 'undo' },
  { command: 'redo', label: 'Redo', icon: 'redo' },
];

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
  { command: 'link', label: 'Add or edit link', icon: 'link' },
  { command: 'math', label: 'Insert math (KaTeX)', icon: 'math' },
  { command: 'diagram', label: 'Insert Mermaid diagram', icon: 'diagram' },
];

export default function FormatBar({ isActive, onCommand, html = false }: FormatBarProps) {
  const renderButton = (spec: ButtonSpec) => {
    if (html && (spec.command === 'task' || spec.command === 'code' || spec.command === 'math' || spec.command === 'diagram'))
      return null;
    const label = html && spec.command === 'image' ? 'Insert image by URL' : spec.label;
    const history = spec.command === 'undo' || spec.command === 'redo';
    const active =
      spec.command === 'h1' || spec.command === 'h2' || spec.command === 'h3'
        ? isActive('heading', spec.command)
        : isActive(spec.command);

    return (
      <button
        key={spec.command}
        type="button"
        class="btn btn--ghost"
        data-tooltip={label}
        aria-label={label}
        aria-pressed={
          history ||
          ['table', 'image', 'rule', 'math', 'diagram'].includes(spec.command) ||
          (html && spec.command === 'link')
            ? undefined
            : active
        }
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onCommand(spec.command, spec.value)}
      >
        {spec.text ? (
          <span style={{ fontSize: '11px', fontWeight: 700 }}>{spec.text}</span>
        ) : spec.icon ? (
          <Icon name={spec.icon} />
        ) : null}
      </button>
    );
  };

  return (
    <div class="formatbar" role="group" aria-label="Text formatting">
      {GROUP_HISTORY.map(renderButton)}
      <span class="formatbar__sep" />
      {GROUP_INLINE.map(renderButton)}
      <span class="formatbar__sep" />
      {GROUP_HEADINGS.map(renderButton)}
      <span class="formatbar__sep" />
      {GROUP_BLOCKS.map(renderButton)}
      <span class="formatbar__sep" />
      {GROUP_MISC.map(renderButton)}
    </div>
  );
}
