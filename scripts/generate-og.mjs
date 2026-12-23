#!/usr/bin/env node
/**
 * Generates public/og-image.png (1200x630) using Playwright so it matches the
 * #MD mark, Markdown.ai.id by Sintaks.dev lockup, and accurate privacy copy.
 */
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const OUT = resolve('public/og-image.png');
const markSvg = readFileSync(resolve('public/sintaks-mark.svg'), 'utf8');

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1200px;
      height: 630px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      padding: 68px 84px;
      background:
        radial-gradient(ellipse 900px 620px at 96% 84%, rgba(0, 82, 190, 0.38), transparent 68%),
        radial-gradient(ellipse 680px 460px at 14% 12%, rgba(0, 98, 225, 0.16), transparent 62%),
        linear-gradient(135deg, #0b1220 0%, #0e192f 55%, #0c1f3d 100%);
      color: #f4f7fb;
      font-family: 'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      overflow: hidden;
    }
    .lockup {
      display: flex;
      align-items: center;
      gap: 22px;
      margin-bottom: 42px;
    }
    .mark {
      width: 82px;
      height: 82px;
      flex-shrink: 0;
      display: flex;
    }
    .mark svg {
      width: 82px;
      height: 82px;
      display: block;
    }
    .brand {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      line-height: 1;
    }
    .wordmark {
      font-size: 52px;
      font-weight: 800;
      letter-spacing: -1.8px;
      color: #f4f7fb;
    }
    .accent {
      color: #6ea8ff;
    }
    .byline {
      margin-top: 8px;
      font-size: 20px;
      font-weight: 600;
      letter-spacing: 0.2px;
      color: #9aa5b5;
    }
    .byline strong {
      color: #f4f7fb;
      font-weight: 700;
    }
    h1 {
      font-size: 56px;
      font-weight: 800;
      line-height: 1.12;
      letter-spacing: -1.2px;
      max-width: 1020px;
      color: #ffffff;
    }
    .subtitle {
      margin-top: 24px;
      font-size: 25px;
      line-height: 1.45;
      color: #b8c4d6;
      max-width: 960px;
    }
    .pills {
      display: flex;
      gap: 14px;
      margin-top: 38px;
    }
    .pill {
      padding: 10px 22px;
      border-radius: 999px;
      border: 1.5px solid rgba(154, 179, 214, 0.36);
      background: rgba(255, 255, 255, 0.04);
      font-size: 20px;
      font-weight: 600;
      color: #e6eef9;
    }
    .meta {
      margin-top: 26px;
      display: flex;
      align-items: center;
      gap: 18px;
      font-size: 22px;
      font-weight: 700;
      color: #5b9dff;
    }
    .meta .dot {
      color: rgba(184, 196, 214, 0.5);
      font-weight: 400;
    }
    .meta .repo {
      font-weight: 600;
      color: #9fb3cf;
    }
  </style>
</head>
<body>
  <div class="lockup">
    <div class="mark">${markSvg}</div>
    <div class="brand">
      <div class="wordmark">Markdown<span class="accent">.ai.id</span></div>
      <div class="byline">by <strong>Sintaks</strong><span class="accent">.dev</span></div>
    </div>
  </div>
  <h1>Clean up AI-generated Markdown &amp; HTML, right in your browser</h1>
  <p class="subtitle">
    Offline-first editor with live preview, Mermaid diagrams, KaTeX math,
    and one-click export. No account, no upload — documents stay local.
  </p>
  <div class="pills">
    <span class="pill">Offline-first PWA</span>
    <span class="pill">Documents stay local</span>
    <span class="pill">Free &amp; open source</span>
  </div>
  <div class="meta">
    <span>markdown.ai.id</span>
    <span class="dot">·</span>
    <span class="repo">github.com/sintaksdev/markdown-editor</span>
  </div>
</body>
</html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.screenshot({ path: OUT, type: 'png' });
  console.log(`wrote ${OUT} (1200x630)`);
} finally {
  await browser.close();
}
