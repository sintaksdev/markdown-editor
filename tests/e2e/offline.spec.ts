import { expect, test } from '@playwright/test';

test('loads and edits with the network disabled after install', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });

  // Wait until Workbox has precached the shell and the lazy chunks.
  await page.waitForFunction(
    async () => {
      const names = await caches.keys();
      if (names.length === 0) return false;
      const cache = await caches.open(names[0] as string);
      const keys = await cache.keys();
      return keys.some((request) => request.url.endsWith('index.html'));
    },
    undefined,
    { timeout: 20_000 },
  );

  await context.setOffline(true);
  await page.reload();

  await expect(page.locator('.cm-content')).toContainText('Welcome to Sintaks.dev Editor');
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
