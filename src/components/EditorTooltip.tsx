import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

const TOOLTIP_ID = 'editor-tooltip';
const targetOf = (node: EventTarget | null) =>
  node instanceof Element ? node.closest<HTMLElement>('[data-tooltip]') : null;

export default function EditorTooltip() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const bubble = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Escape dismisses the tooltip. Closing the activity panel with Escape
    // synchronously restores focus to its rail trigger inside the same
    // keypress, and that focusin would re-show a tooltip right after the
    // dismissal. Suppress focus-triggered tooltips until the next genuine
    // keypress or pointer movement instead of racing the focus restoration.
    let suppressFocus = false;
    const show = (target: HTMLElement, delay: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        setAnchor(target.isConnected ? target : null);
      }, delay);
    };
    const dismiss = (delay = 0) => {
      clearTimeout(timer);
      if (delay) timer = setTimeout(() => setAnchor(null), delay);
      else setAnchor(null);
    };
    const containsBubble = (target: EventTarget | null) =>
      target instanceof Node && bubble.current?.contains(target);
    const over = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      suppressFocus = false;
      if (containsBubble(event.target)) {
        clearTimeout(timer);
        return;
      }
      const target = targetOf(event.target);
      if (target && target !== targetOf(event.relatedTarget)) show(target, 360);
    };
    const out = (event: PointerEvent) => {
      const target = targetOf(event.target);
      if (
        event.pointerType === 'mouse' &&
        !containsBubble(event.relatedTarget) &&
        ((target &&
          !target.matches(':focus-visible') &&
          target !== targetOf(event.relatedTarget)) ||
          (containsBubble(event.target) && !targetOf(event.relatedTarget)))
      ) {
        dismiss(140);
      }
    };
    const focus = (event: FocusEvent) => {
      if (suppressFocus) return;
      const target = targetOf(event.target);
      if (target?.matches(':focus-visible')) show(target, 0);
    };
    const blur = (event: FocusEvent) => {
      if (targetOf(event.target)) dismiss();
    };
    const hide = () => dismiss();
    // Capture phase, so suppression is already active when the panel's
    // bubble-phase Escape handler restores focus within the same keypress.
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        suppressFocus = true;
        dismiss();
      } else {
        suppressFocus = false;
      }
    };

    document.addEventListener('pointerover', over);
    document.addEventListener('pointerout', out);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', blur);
    document.addEventListener('click', hide, true);
    document.addEventListener('keydown', key, true);
    document.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerover', over);
      document.removeEventListener('pointerout', out);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', blur);
      document.removeEventListener('click', hide, true);
      document.removeEventListener('keydown', key, true);
      document.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, []);

  useLayoutEffect(() => {
    const node = bubble.current;
    if (!anchor?.isConnected || !node) return;

    const rect = anchor.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = node;
    const rail =
      anchor.dataset.tooltipSide === 'rail' && window.matchMedia('(min-width: 900px)').matches;
    const gap = 6;
    const x = rail ? rect.right + gap : rect.left + (rect.width - width) / 2;
    const y = rail
      ? rect.top + (rect.height - height) / 2
      : rect.bottom + height + gap > window.innerHeight
        ? rect.top - height - gap
        : rect.bottom + gap;
    node.style.left = `${Math.max(gap, Math.min(x, window.innerWidth - width - gap))}px`;
    node.style.top = `${Math.max(gap, Math.min(y, window.innerHeight - height - gap))}px`;

    const previous = anchor.getAttribute('aria-describedby');
    const name = anchor.getAttribute('aria-label') ?? anchor.textContent?.trim();
    if (name === anchor.dataset.tooltip) return;
    anchor.setAttribute('aria-describedby', previous ? `${previous} ${TOOLTIP_ID}` : TOOLTIP_ID);
    return () => {
      if (previous) anchor.setAttribute('aria-describedby', previous);
      else anchor.removeAttribute('aria-describedby');
    };
  }, [anchor]);

  if (!anchor?.dataset.tooltip || !anchor.isConnected) return null;
  return (
    <div class="editor-tooltip" id={TOOLTIP_ID} role="tooltip" ref={bubble}>
      {anchor.dataset.tooltip}
    </div>
  );
}
