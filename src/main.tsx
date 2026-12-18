import { render } from 'preact';
import '@fontsource-variable/plus-jakarta-sans/index.css';
import './styles/tokens.css';
import './styles/app.css';
import './styles/preview.css';
import App from './App';

const host = document.getElementById('app');
if (host) render(<App />, host);
