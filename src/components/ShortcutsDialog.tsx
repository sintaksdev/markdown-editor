import { formatShortcut, shortcutsByGroup } from '../lib/shortcuts';
import Modal from './Modal';

interface ShortcutsDialogProps {
  onClose: () => void;
}

export default function ShortcutsDialog({ onClose }: ShortcutsDialogProps) {
  return (
    <Modal
      title="Keyboard shortcuts"
      onClose={onClose}
      wide
      footer={
        <button type="button" class="btn" onClick={onClose}>
          Close
        </button>
      }
    >
      <p class="pane__note" style={{ margin: 0 }}>
        These keys are reserved for the editor. Browser commands such as Ctrl/Cmd+N, O, T, W, L and
        P are left alone, and find falls back to the browser whenever Source is closed.
      </p>
      {shortcutsByGroup().map((section) => (
        <section
          key={section.group}
          class="shortcuts__group"
          aria-labelledby={`shortcuts-${section.group}`}
        >
          <h3 id={`shortcuts-${section.group}`} class="activity__label">
            {section.group}
          </h3>
          {section.items.map((shortcut) => (
            <div key={shortcut.id} class="shortcuts__row">
              <div class="shortcuts__text">
                <span class="shortcuts__label">{shortcut.label}</span>
                {shortcut.note ? <span class="shortcuts__note">{shortcut.note}</span> : null}
              </div>
              <span class="shortcuts__keys">
                {shortcut.combos.map((combo) => (
                  <kbd key={combo}>{formatShortcut(combo)}</kbd>
                ))}
              </span>
            </div>
          ))}
        </section>
      ))}
    </Modal>
  );
}
