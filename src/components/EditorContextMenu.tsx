import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import type { DocType } from '../lib/types';
import Icon, { type IconName } from './Icon';

export interface ContextMenuState {
  x: number;
  y: number;
  pane: 'source' | 'rich';
  hasSelection: boolean;
}

interface EditorContextMenuProps {
  menu: ContextMenuState;
  docType: DocType;
  onCommand: (command: string) => void;
  onInsertMath: () => void;
  onInsertMermaid: () => void;
  onInsertMedia: () => void;
  onClose: () => void;
}

interface MenuItemSpec {
  id: string;
  label: string;
  icon?: IconName;
  hint?: string;
  run: () => void;
}

export default function EditorContextMenu({
  menu,
  docType,
  onCommand,
  onInsertMath,
  onInsertMermaid,
  onInsertMedia,
  onClose,
}: EditorContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isMarkdown = docType === 'markdown';

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pad = 8;
    const left = Math.max(pad, Math.min(menu.x, window.innerWidth - rect.width - pad));
    const top = Math.max(pad, Math.min(menu.y, window.innerHeight - rect.height - pad));
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    const firstItem = el.querySelector<HTMLButtonElement>('[role="menuitem"]');
    firstItem?.focus();
  }, [menu.x, menu.y]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      const items = Array.from(
        ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [],
      );
      if (items.length === 0) return;
      const index = items.indexOf(document.activeElement as HTMLButtonElement);
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        items[(index + 1) % items.length]?.focus();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        items[(index - 1 + items.length) % items.length]?.focus();
      } else if (event.key === 'Home') {
        event.preventDefault();
        items[0]?.focus();
      } else if (event.key === 'End') {
        event.preventDefault();
        items[items.length - 1]?.focus();
      }
    };
    const close = () => onClose();

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [onClose]);

  const act = (fn: () => void) => () => {
    onClose();
    fn();
  };

  const showFormat = isMarkdown || menu.pane === 'rich';

  const formatItems: MenuItemSpec[] = showFormat
    ? [
        { id: 'bold', label: 'Bold', icon: 'bold', hint: '⌘B', run: act(() => onCommand('bold')) },
        {
          id: 'italic',
          label: 'Italic',
          icon: 'italic',
          hint: '⌘I',
          run: act(() => onCommand('italic')),
        },
        {
          id: 'strike',
          label: 'Strikethrough',
          icon: 'strike',
          run: act(() => onCommand('strike')),
        },
        ...(isMarkdown
          ? [
              {
                id: 'code',
                label: 'Inline code',
                icon: 'code' as IconName,
                run: act(() => onCommand('code')),
              },
            ]
          : []),
        { id: 'link', label: 'Link', icon: 'link', hint: '⌘K', run: act(() => onCommand('link')) },
      ]
    : [];

  const blockItems: MenuItemSpec[] = showFormat
    ? [
        { id: 'bullet', label: 'Bullet list', icon: 'bullet', run: act(() => onCommand('bullet')) },
        ...(isMarkdown
          ? [
              {
                id: 'task',
                label: 'Task list',
                icon: 'task' as IconName,
                run: act(() => onCommand('task')),
              },
            ]
          : []),
        { id: 'quote', label: 'Blockquote', icon: 'quote', run: act(() => onCommand('quote')) },
        {
          id: 'codeblock',
          label: 'Code block',
          icon: 'codeblock',
          run: act(() => onCommand('codeblock')),
        },
        { id: 'table', label: 'Table', icon: 'table', run: act(() => onCommand('table')) },
        { id: 'rule', label: 'Divider', icon: 'rule', run: act(() => onCommand('rule')) },
      ]
    : [];

  const insertItems: MenuItemSpec[] = [
    ...(isMarkdown
      ? [
          {
            id: 'math',
            label: 'Math (KaTeX)…',
            icon: 'math' as IconName,
            run: act(onInsertMath),
          },
          {
            id: 'mermaid',
            label: 'Mermaid diagram…',
            icon: 'diagram' as IconName,
            run: act(onInsertMermaid),
          },
        ]
      : []),
    {
      id: 'image',
      label: 'Image or media…',
      icon: 'image',
      run: act(onInsertMedia),
    },
  ];

  const renderItem = (item: MenuItemSpec) => (
    <button
      key={item.id}
      type="button"
      role="menuitem"
      class="ctx-menu__item"
      onClick={item.run}
    >
      {item.icon ? <Icon name={item.icon} size={15} /> : null}
      <span class="ctx-menu__label">{item.label}</span>
      {item.hint ? <span class="ctx-menu__hint">{item.hint}</span> : null}
    </button>
  );

  return (
    <div
      ref={ref}
      class="ctx-menu"
      role="menu"
      aria-label={menu.hasSelection ? 'Format selection' : 'Insert or format'}
      style={{ left: `${menu.x}px`, top: `${menu.y}px` }}
      onContextMenu={(event) => event.preventDefault()}
    >
      {showFormat ? (
        <>
          <div class="ctx-menu__label-head">{menu.hasSelection ? 'Format selection' : 'Format'}</div>
          <div class="ctx-menu__headings" role="group" aria-label="Headings">
            {(['h1', 'h2', 'h3'] as const).map((h) => (
              <button
                key={h}
                type="button"
                role="menuitem"
                class="ctx-menu__chip"
                onClick={act(() => onCommand(h))}
              >
                {h.toUpperCase()}
              </button>
            ))}
          </div>
          {formatItems.map(renderItem)}
          <div class="ctx-menu__sep" />
          <div class="ctx-menu__label-head">Blocks</div>
          {blockItems.map(renderItem)}
          <div class="ctx-menu__sep" />
        </>
      ) : null}
      <div class="ctx-menu__label-head">Insert</div>
      {insertItems.map(renderItem)}
    </div>
  );
}
