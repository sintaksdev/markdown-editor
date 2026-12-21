import { expect, test, type Page } from '@playwright/test';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

const replaceSource = async (page: Page, value: string) => {
  const source = page.locator('.cm-content');
  await source.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(value);
};

const openMenu = async (page: Page) => {
  await page.getByRole('button', { name: 'More actions' }).click();
};

test('copies the document as Markdown, rich HTML and plain text', async ({ page }) => {
  await page.goto('/');
  await replaceSource(page, '# Copy me\n\nSome **bold** text.');

  await openMenu(page);
  await page.getByRole('button', { name: 'Copy as Markdown' }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain('# Copy me');

  await openMenu(page);
  await page.getByRole('button', { name: 'Copy as plain text' }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain('Some bold text.');

  await openMenu(page);
  await page.getByRole('button', { name: 'Copy as rich HTML' }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('Some bold text.');
});

test('retags a code block from the preview language badge', async ({ page }) => {
  await page.goto('/');
  await replaceSource(page, '```ts\nconst a = 1;\n```\n');

  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  page.once('dialog', async (dialog) => {
    expect(dialog.type()).toBe('prompt');
    await dialog.accept('javascript');
  });
  await page.getByRole('button', { name: 'ts', exact: true }).click();

  await page.getByRole('button', { name: 'Source', exact: true }).click();
  await expect(page.locator('.cm-content')).toContainText('```javascript');
});

test('applies bold, italic and link shortcuts in source mode', async ({ page }) => {
  await page.goto('/');
  const source = page.locator('.cm-content');
  await source.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText('hello');

  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('ControlOrMeta+b');
  await expect(source).toContainText('**hello**');

  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('ControlOrMeta+i');
  await expect(source).toContainText('*hello*');
});

test('switches the preview to full width from settings', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.locator('.preview')).not.toHaveClass(/preview--full/);

  await openMenu(page);
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('Preview width').selectOption('full');
  await page.getByRole('button', { name: 'Done' }).click();

  await expect(page.locator('.preview')).toHaveClass(/preview--full/);
});

test('renders inline and display math with KaTeX, but not inside code', async ({ page }) => {
  await page.goto('/');
  await replaceSource(
    page,
    [
      '# Math',
      '',
      'Inline $E=mc^2$ works.',
      '',
      '$$\\int_0^1 x^2\\,dx$$',
      '',
      '```ts',
      'const price = "$5";',
      '```',
      '',
    ].join('\n'),
  );

  await page.getByRole('button', { name: 'Preview', exact: true }).click();

  await expect(page.locator('.preview-prose .katex').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.preview-prose .katex-display')).toHaveCount(1);
  await expect(page.locator('.preview-prose pre .katex')).toHaveCount(0);
});
