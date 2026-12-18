import { expect, test, type Page } from '@playwright/test';

const SAMPLE = `# E2E Title

| Model | Price |
| --- | --- |
| gpt-4o | $2.50 |

- [x] tables survive
- [ ] task lists survive

\`\`\`ts
const answer = 42;
\`\`\`
`;

const replaceSource = async (page: Page, value: string) => {
  const source = page.locator('.cm-content');
  await source.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(value);
};

test('boots with a saved local workspace', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.cm-content')).toContainText('Welcome to Sintaks.dev Editor');
  await expect(page.locator('.statusbar')).toContainText('Saved locally');
});

test('edits markdown, renders preview and survives a reload', async ({ page }) => {
  await page.goto('/');
  await replaceSource(page, SAMPLE);

  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  const preview = page.locator('.preview-prose');
  await expect(preview.locator('h1')).toHaveText('E2E Title');
  await expect(preview.locator('table')).toBeVisible();
  await expect(preview.locator('input[type="checkbox"]').first()).toBeVisible();
  await expect(preview.locator('.code-block')).toBeVisible();

  await expect(page.locator('.statusbar')).toContainText('Saved locally', { timeout: 10_000 });
  await page.reload();

  // The last view mode is remembered, so return to source before checking raw content.
  await page.getByRole('button', { name: 'Source', exact: true }).click();
  await expect(page.locator('.cm-content')).toContainText('E2E Title');
  await expect(page.locator('.cm-content')).toContainText('const answer = 42;');
});

test('downloads the active document', async ({ page }) => {
  await page.goto('/');
  await replaceSource(page, '# Download me\n');

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /download/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.md$/);
});

test('cleans AI output from the tools menu', async ({ page }) => {
  await page.goto('/');
  await replaceSource(page, 'Sure! Here is the document:\n\n### Title\n\n- one\n    - two\n');

  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('button', { name: 'Clean AI output' }).click();
  await expect(page.getByRole('dialog', { name: 'Clean AI output' })).toBeVisible();
  await page.getByRole('button', { name: 'Apply changes' }).click();

  await expect(page.locator('.cm-content')).toContainText('# Title');
  await expect(page.locator('.cm-content')).not.toContainText('Sure!');
});

test('switches modes on a phone viewport', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile-only flow');
  await page.goto('/');

  await expect(page.locator('.cm-content')).toBeVisible();
  await expect(page.locator('.preview-prose')).toHaveCount(0);

  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.locator('.preview-prose h1').first()).toBeVisible();

  await page.getByRole('button', { name: 'Source', exact: true }).click();
  await expect(page.locator('.cm-content')).toBeVisible();
});
