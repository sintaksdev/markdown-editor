import { useEffect, useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import Icon, { type IconName } from './Icon';

interface ToolbarMenuProps {
  id: string;
  label: string;
  /** Accessible name when it should differ from the visible label. */
  ariaLabel?: string;
  /** Accessible name of the opened list. */
  menuLabel: string;
  icon: IconName;
  tooltip: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Receives a `close` that also returns focus to the trigger. */
  children: (close: () => void) => ComponentChildren;
}

/**
 * A toolbar button that opens a short list of actions. Listeners are mounted
 * once and read live state from refs, so a menu opened by a keyboard shortcut
 * can be dismissed the instant it appears.
 */
export default function ToolbarMenu(props: ToolbarMenuProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const live = useRef(props);
  live.current = props;

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      const { open, onOpenChange } = live.current;
      if (open && !wrap.current?.contains(event.target as Node)) onOpenChange(false);
    };
    const escape = (event: KeyboardEvent) => {
      const { open, onOpenChange } = live.current;
      if (event.key !== 'Escape' || !open) return;
      event.preventDefault();
      onOpenChange(false);
      trigger.current?.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, []);

  // Opening from a keyboard shortcut leaves focus elsewhere, so move it into the menu.
  useEffect(() => {
    if (!props.open) return;
    if (!wrap.current?.contains(document.activeElement)) {
      wrap.current?.querySelector<HTMLButtonElement>('.menu button')?.focus();
    }
  }, [props.open]);

  const close = () => {
    props.onOpenChange(false);
    trigger.current?.focus();
  };

  return (
    <div
      class="menu-wrap"
      ref={wrap}
      onBlur={(event) => {
        if (
          event.relatedTarget instanceof Node &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          props.onOpenChange(false);
        }
      }}
    >
      <button
        type="button"
        class="btn btn--ghost"
        ref={trigger}
        aria-label={props.ariaLabel ?? props.label}
        aria-expanded={props.open}
        aria-controls={props.open ? props.id : undefined}
        data-tooltip={props.tooltip}
        onClick={() => props.onOpenChange(!props.open)}
      >
        <Icon name={props.icon} /> <span class="btn__label">{props.label}</span>{' '}
        <Icon name="chevron-down" size={14} class="btn__caret" />
      </button>
      {props.open ? (
        <div class="menu" id={props.id} role="group" aria-label={props.menuLabel}>
          {props.children(close)}
        </div>
      ) : null}
    </div>
  );
}
