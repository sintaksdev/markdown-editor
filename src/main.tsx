import { render } from 'preact';
import '@fontsource-variable/plus-jakarta-sans/index.css';
import './styles/tokens.css';
import './styles/app.css';
import './styles/preview.css';
import App from './App';

// Apply the persisted theme before the first paint so dark-mode users never see
// a light flash while IndexedDB loads.
const applyStoredTheme = (): void => {
  let preference: 'system' | 'light' | 'dark' = 'system';
  try {
    const raw = localStorage.getItem('sintaks-editor-preferences');
    if (raw) {
      const parsed = JSON.parse(raw) as { theme?: 'system' | 'light' | 'dark' };
      if (parsed.theme) preference = parsed.theme;
    }
  } catch {
    // fall back to the system setting
  }
  const resolved =
    preference === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : preference;
  document.documentElement.dataset.theme = resolved;
};

applyStoredTheme();

const host = document.getElementById('app');
if (host) {
  // The shell HTML inside #app is crawlable static content shown while the
  // bundle loads; render() alone does not remove it, so clear it first.
  host.replaceChildren();
  render(<App />, host);
}
