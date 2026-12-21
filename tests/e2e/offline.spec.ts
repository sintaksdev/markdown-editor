import { expect, test } from '@playwright/test';

test('loads and edits with the network disabled after install', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });

  // Wait until Workbox has precached the lazy chunks, not just the shell:
  // index.html lands first, and going offline before the rest finishes
  // leaves the preview chunk missing.
  await page.waitForFunction(
    async () => {
      for (const name of await caches.keys()) {
        const cache = await caches.open(name);
        const keys = await cache.keys();
        if (keys.some((request) => request.url.includes('PreviewPane'))) return true;
      }
      return false;
    },
    undefined,
    { timeout: 20_000 },
  );

  await context.setOffline(true);
  await page.reload();

  await expect(page.locator('.cm-content')).toContainText('Welcome to Sintaks.dev Markdown Editor');
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.locator('.preview-prose h1').first()).toBeVisible();

  await context.setOffline(false);
});

test('serves a web app manifest with icons', async ({ request }) => {
  const manifest = await request.get('/manifest.webmanifest');
  expect(manifest.ok()).toBe(true);
  const body = (await manifest.json()) as { icons: { src: string; sizes: string }[] };
  expect(body.icons.length).toBeGreaterThanOrEqual(3);
  expect(body.icons.some((icon) => icon.sizes === '512x512')).toBe(true);
});
