#!/usr/bin/env node
/**
 * Regenerates docs/images/screenshot-{light,dark}.png from a production build.
 *
 * Serves dist/ on a local port, opens the app in both colour schemes at the
 * split-view desktop layout, and captures the editor shell. Run `pnpm build`
 * first, or let this script build for you with `--build`.
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = Number(process.env.SCREENSHOT_PORT ?? 4188);
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = 'docs/images';

const run = (command, args) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit' });
    child.on('exit', (code) =>
      code === 0 ? resolve() : reject(new Error(`${command} exited with ${code}`)),
    );
  });

const waitForServer = async () => {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(BASE, { redirect: 'manual' });
      if (response.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`preview server did not start on ${BASE}`);
};

const capture = async (browser, colorScheme, file) => {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    colorScheme,
  });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.locator('.cm-content').waitFor();
  await page.evaluate(() => document.fonts.ready);
  // Settle the split-view layout and the lazy visual editor.
  await page.locator('.markdown-wysiwyg').first().waitFor({ timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(800);
  // Drop the "Ready to work offline" toast the service worker raises on load.
  const dismiss = page.getByRole('button', { name: 'Dismiss' });
  while (await dismiss.count()) {
    await dismiss.first().click().catch(() => {});
    await page.waitForTimeout(200);
  }
  await page.screenshot({ path: `${OUT}/${file}` });
  await context.close();
  console.log(`wrote ${OUT}/${file}`);
};

if (process.argv.includes('--build')) {
  await run('pnpm', ['build']);
}

mkdirSync(OUT, { recursive: true });

const server = spawn('pnpm', ['preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], {
  stdio: 'ignore',
});

try {
  await waitForServer();
  const browser = await chromium.launch();
  try {
    await capture(browser, 'light', 'screenshot-light.png');
    await capture(browser, 'dark', 'screenshot-dark.png');
  } finally {
    await browser.close();
  }
} finally {
  server.kill();
}
