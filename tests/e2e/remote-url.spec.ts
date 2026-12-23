import { expect, test } from '@playwright/test';
import { openSection } from './helpers';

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
