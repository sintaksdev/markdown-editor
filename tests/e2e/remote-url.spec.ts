import { expect, test } from '@playwright/test';
import { openMenu, openSection } from './helpers';

test('auto-loads a remote Markdown file from ?url= and cleans the address bar', async ({ page }) => {
  await page.route('https://example.test/guide.md', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/markdown; charset=utf-8',
      body: '# Loaded From Query\n\nRemote body text.',
    }),
  );

  await page.goto('/?url=https%3A%2F%2Fexample.test%2Fguide.md');
  await expect(page.locator('.cm-content')).toContainText('# Loaded From Query');
  await expect(page.getByRole('textbox', { name: 'Document name' })).toHaveValue('guide.md');
  await expect(page).toHaveURL(/\/$/);
});

test('strips the linked URL before the app boots so analytics never sees it', async ({ page }) => {
  await page.goto('/?url=https%3A%2F%2Fexample.test%2Fsecret.md%3Ftoken%3Dabc123');

  // The inline bootstrap resolves the link and clears the query string before any
  // deferred script (including the analytics beacon) can read the location.
  expect(await page.evaluate(() => window.__linkedDocumentUrl)).toBe(
    'https://example.test/secret.md?token=abc123',
  );
  expect(await page.evaluate(() => window.location.search)).toBe('');
});

test('opens a remote file from the Open from URL modal', async ({ page }) => {
  await page.route('https://raw.githubusercontent.com/demo/repo/main/notes.md', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/plain; charset=utf-8',
      body: '# GitHub Blob Note\n\nFetched via raw URL.',
    }),
  );

  await page.goto('/');
  await openSection(page, 'Files');
  await page.getByRole('button', { name: 'Open from URL' }).click();
  await page
    .getByLabel('Markdown or HTML file URL')
    .fill('https://github.com/demo/repo/blob/main/notes.md');
  await page.getByRole('dialog', { name: 'Open from URL' }).getByRole('button', { name: 'Open' }).click();

  await expect(page.locator('.cm-content')).toContainText('# GitHub Blob Note');
  await expect(page.getByRole('textbox', { name: 'Document name' })).toHaveValue('notes.md');
});

test('explains what is measured from the Help dialog', async ({ page }) => {
  await page.goto('/');
  await openMenu(page);
  await page.getByRole('button', { name: /^Help/ }).click();
  await page.getByRole('dialog', { name: 'Help' }).getByRole('button', { name: 'Privacy' }).click();

  const dialog = page.getByRole('dialog', { name: 'Privacy' });
  await expect(dialog).toContainText('Your documents stay on this device');
  await expect(dialog).toContainText('Cloudflare Web Analytics');
  await expect(dialog).toContainText('no cookies');
  await expect(dialog).not.toContainText('telemetry');
});
