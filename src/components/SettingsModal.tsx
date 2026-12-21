import { useEffect, useState } from 'preact/hooks';
import type { EditorPreferences, ThemePreference, ViewMode } from '../lib/types';
import Modal from './Modal';

interface SettingsModalProps {
  preferences: EditorPreferences;
  onChange: <Key extends keyof EditorPreferences>(key: Key, value: EditorPreferences[Key]) => void;
  onRequestPersistentStorage: () => void;
  onOpenShortcuts: () => void;
  onClose: () => void;
}

const MODES: ViewMode[] = ['split', 'source', 'wysiwyg', 'preview'];

export default function SettingsModal({
  preferences,
  onChange,
  onRequestPersistentStorage,
  onOpenShortcuts,
  onClose,
}: SettingsModalProps) {
  const [usage, setUsage] = useState<string>('');

  useEffect(() => {
    void navigator.storage?.estimate?.().then((estimate) => {
      const used = estimate.usage ?? 0;
      setUsage(`${(used / 1024 / 1024).toFixed(1)} MB used in this browser`);
    });
  }, []);

  return (
    <Modal
      title="Settings"
      onClose={onClose}
      footer={
        <button type="button" class="btn btn--primary" onClick={onClose}>
          Done
        </button>
      }
    >
      <label class="field">
        <span class="field__label">
          Theme
          <span class="field__hint">System follows your OS setting.</span>
        </span>
        <select
          value={preferences.theme}
          onChange={(event) =>
            onChange('theme', (event.target as HTMLSelectElement).value as ThemePreference)
          }
        >
          <option value="system">System</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </label>

      <label class="field">
        <span class="field__label">Font size</span>
        <input
          type="number"
          min={12}
          max={22}
          value={preferences.fontSize}
          onChange={(event) =>
            onChange(
              'fontSize',
              Math.max(12, Math.min(22, Number((event.target as HTMLInputElement).value))),
            )
          }
        />
      </label>

      <label class="field">
        <span class="field__label">Editor font</span>
        <select
          value={preferences.fontFamily}
          onChange={(event) =>
            onChange('fontFamily', (event.target as HTMLSelectElement).value as 'sans' | 'mono')
          }
        >
          <option value="sans">Plus Jakarta Sans</option>
          <option value="mono">Monospace</option>
        </select>
      </label>

      <label class="field">
        <span class="field__label">
          Preview width
          <span class="field__hint">Comfortable caps line length for reading.</span>
        </span>
        <select
          value={preferences.previewWidth}
          onChange={(event) =>
            onChange(
              'previewWidth',
              (event.target as HTMLSelectElement).value as 'comfortable' | 'full',
            )
          }
        >
          <option value="comfortable">Comfortable</option>
          <option value="full">Full width</option>
        </select>
      </label>

      <label class="field">
        <span class="field__label">
          Vim keybindings
          <span class="field__hint">Loaded on demand for the source editor.</span>
        </span>
        <input
          type="checkbox"
          checked={preferences.vimKeymap}
          onChange={(event) => onChange('vimKeymap', (event.target as HTMLInputElement).checked)}
        />
      </label>

      <label class="field">
        <span class="field__label">Wrap long lines</span>
        <input
          type="checkbox"
          checked={preferences.wordWrap}
          onChange={(event) => onChange('wordWrap', (event.target as HTMLInputElement).checked)}
        />
      </label>

      <label class="field">
        <span class="field__label">Show line numbers</span>
        <input
          type="checkbox"
          checked={preferences.lineNumbers}
          onChange={(event) => onChange('lineNumbers', (event.target as HTMLInputElement).checked)}
        />
      </label>

      <label class="field">
        <span class="field__label">
          Desktop layout
          <span class="field__hint">Split shows source and rich text together.</span>
        </span>
        <select
          value={preferences.desktopMode}
          onChange={(event) =>
            onChange('desktopMode', (event.target as HTMLSelectElement).value as ViewMode)
          }
        >
          {MODES.map((mode) => (
            <option key={mode} value={mode}>
              {mode}
            </option>
          ))}
        </select>
      </label>

      <label class="field">
        <span class="field__label">Mobile layout</span>
        <select
          value={preferences.mobileMode}
          onChange={(event) =>
            onChange('mobileMode', (event.target as HTMLSelectElement).value as ViewMode)
          }
        >
          {MODES.filter((mode) => mode !== 'split').map((mode) => (
            <option key={mode} value={mode}>
              {mode}
            </option>
          ))}
        </select>
      </label>

      <div class="field">
        <span class="field__label">
          Keyboard shortcuts
          <span class="field__hint">Editor keys that leave browser shortcuts alone.</span>
        </span>
        <button type="button" class="btn" onClick={onOpenShortcuts}>
          View shortcuts
        </button>
      </div>

      <div class="field">
        <span class="field__label">
          Storage
          <span class="field__hint">{usage || 'Documents stay in this browser only.'}</span>
        </span>
        <button type="button" class="btn" onClick={onRequestPersistentStorage}>
          Request persistent storage
        </button>
      </div>
    </Modal>
  );
}
