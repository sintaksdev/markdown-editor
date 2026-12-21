#!/usr/bin/env node
/**
 * Generates the sintaks.dev editor lockup.
 *
 * The mark and wordmark come from https://www.sintaks.dev/sintaks-logo.svg:
 * same 64 unit square inset by 4 and scaled by 0.875, same Plus Jakarta Sans
 * ExtraBold wordmark at 40 units with -2 tracking, and the same textLength="144"
 * compression on "Sintaks" so the letters sit exactly like the site's logo.
 * "markdown editor" is added underneath as the product line, tracked out to
 * match the wordmark width so the lockup reads as one unit.
 *
 * Two files are written from one source: the app imports the themeable variant
 * inline, and the brand asset keeps fixed colours for standalone use.
 */
import { writeFileSync } from 'node:fs';

const WORDMARK_FONT =
  "'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', ui-sans-serif, Arial, sans-serif";

const lockup = ({
  mark,
  ink,
  word,
  dev,
  editor,
  standalone,
}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 324 80"${
  standalone ? ' width="324" height="80" role="img" aria-labelledby="sintaks-logo-title"' : ''
}>
${
  standalone
    ? `  <title id="sintaks-logo-title">Sintaks.dev Markdown Editor</title>
`
    : ''
}  <g transform="translate(4 4) scale(0.875)">
    <rect width="64" height="64" rx="12" fill="${mark}"/>
    <g fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M27 22 17 32 27 42"/>
      <path d="M31 42 35 22"/>
      <path d="M37 22 47 32 37 42"/>
    </g>
  </g>
  <g font-family="${WORDMARK_FONT}" font-size="40" font-weight="800" letter-spacing="-2">
    <text x="72" y="45" fill="${word}" textLength="144" lengthAdjust="spacingAndGlyphs">Sintaks</text>
    <text x="216" y="45" fill="${dev}">.dev</text>
  </g>
  <text x="72" y="70" font-family="${WORDMARK_FONT}" font-size="19" font-weight="600" letter-spacing="1.5" fill="${editor}" textLength="216" lengthAdjust="spacingAndGlyphs">markdown editor</text>
</svg>
`;

const mark = ({
  fill,
  ink,
  standalone,
}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"${
  standalone ? ' width="64" height="64" role="img" aria-labelledby="sintaks-mark-title"' : ''
}>
${
  standalone
    ? `  <title id="sintaks-mark-title">sintaks.dev</title>
`
    : ''
}  <g transform="translate(4 4) scale(0.875)">
    <rect width="64" height="64" rx="12" fill="${fill}"/>
    <g fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M27 22 17 32 27 42"/>
      <path d="M31 42 35 22"/>
      <path d="M37 22 47 32 37 42"/>
    </g>
  </g>
</svg>
`;

const themeable = lockup({
  mark: 'var(--logo-mark)',
  ink: 'var(--logo-ink)',
  word: 'currentColor',
  dev: 'var(--logo-accent)',
  editor: 'var(--muted-content)',
  standalone: false,
});

const brand = lockup({
  mark: '#0052be',
  ink: '#fdfdfe',
  word: '#14181f',
  dev: '#0052be',
  editor: '#5b6472',
  standalone: true,
});

writeFileSync('src/assets/sintaks-logo.svg', themeable);
writeFileSync(
  'src/assets/sintaks-mark.svg',
  mark({ fill: 'var(--logo-mark)', ink: 'var(--logo-ink)' }),
);
writeFileSync('public/sintaks-logo.svg', brand);
writeFileSync(
  'public/sintaks-mark.svg',
  mark({ fill: '#0052be', ink: '#fdfdfe', standalone: true }),
);
console.log('wrote the sintaks.dev lockup and mark assets');
