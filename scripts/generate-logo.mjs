#!/usr/bin/env node
/**
 * Generates the Markdown.ai.id by Sintaks.dev lockup and #MD mark assets.
 *
 * Uses the approved sintaks.dev color scheme: #0052be mark background,
 * near-white glyph ink, near-black wordmark in light mode (currentColor
 * in the inline themeable variant), and #0052be / --logo-accent highlight.
 */
import { writeFileSync } from 'node:fs';

const WORDMARK_FONT =
  "'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', ui-sans-serif, Arial, sans-serif";

const mdMarkPaths = (ink) => `    <g fill="none" stroke="${ink}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
      <path d="M13.2 23 11.6 41"/>
      <path d="M18.6 23 17 41"/>
      <path d="M9 28.5H21.2"/>
      <path d="M8.8 35.5H21"/>
      <path d="M26 41V23l6.5 10L39 23v18"/>
      <path d="M44.5 23h4c3.9 0 6.5 3.7 6.5 9s-2.6 9-6.5 9h-4Z"/>
    </g>`;

const lockup = ({ mark, ink, word, accent, sub, standalone }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 372 80"${
  standalone ? ' width="372" height="80" role="img" aria-labelledby="md-logo-title"' : ''
}>
${standalone ? `  <title id="md-logo-title">Markdown.ai.id by Sintaks.dev</title>\n` : ''}  <g transform="translate(4 8) scale(0.95)">
    <rect width="64" height="64" rx="14" fill="${mark}"/>
${mdMarkPaths(ink)}
  </g>
  <text x="78" y="42" font-family="${WORDMARK_FONT}" font-size="36" font-weight="800" letter-spacing="-1.4" fill="${word}">Markdown<tspan fill="${accent}">.ai.id</tspan></text>
  <text x="358" y="68" text-anchor="end" font-family="${WORDMARK_FONT}" font-size="19" font-weight="600" letter-spacing="0.1" fill="${sub}">by <tspan fill="${word}">Sintaks</tspan><tspan fill="${accent}">.dev</tspan></text>
</svg>
`;

const mark = ({ fill, ink, radius = 14, standalone }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"${
  standalone ? ' width="64" height="64" role="img" aria-labelledby="md-mark-title"' : ''
}>
${standalone ? `  <title id="md-mark-title">Markdown.ai.id</title>\n` : ''}  <rect width="64" height="64" rx="${radius}" fill="${fill}"/>
${mdMarkPaths(ink)}
</svg>
`;

const themeable = lockup({
  mark: 'var(--logo-mark)',
  ink: 'var(--logo-ink)',
  word: 'currentColor',
  accent: 'var(--logo-accent)',
  sub: 'var(--muted-content)',
  standalone: false,
});

const brand = lockup({
  mark: '#0052be',
  ink: '#fdfdfe',
  word: '#14181f',
  accent: '#0052be',
  sub: '#5b6472',
  standalone: true,
});

writeFileSync('src/assets/sintaks-logo.svg', themeable);
writeFileSync(
  'src/assets/sintaks-mark.svg',
  mark({ fill: 'var(--logo-mark)', ink: 'var(--logo-ink)', radius: 14 }),
);
writeFileSync('public/sintaks-logo.svg', brand);
writeFileSync(
  'public/sintaks-mark.svg',
  mark({ fill: '#0052be', ink: '#fdfdfe', radius: 14, standalone: true }),
);
writeFileSync(
  'public/favicon.svg',
  mark({ fill: '#0052be', ink: '#fdfdfe', radius: 14, standalone: true }),
);
writeFileSync(
  'public/icons/icon.svg',
  mark({ fill: '#0052be', ink: '#fdfdfe', radius: 14, standalone: true }),
);
console.log('wrote the Markdown.ai.id by Sintaks.dev lockup, mark, and favicon assets');
