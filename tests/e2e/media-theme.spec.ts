import { expect, test, type Page } from '@playwright/test';
import { openMenu } from './helpers';

const replaceSource = async (page: Page, value: string) => {
  const source = page.locator('.cm-content');
  await source.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(value);
};

test('renders a mermaid diagram in the preview and keeps the source', async ({ page }) => {
  await page.goto('/');
  await replaceSource(
    page,
    '```mermaid\ngraph TD;\n  A[Start] --> B{Works};\n  B --> C[Done];\n```\n',
  );

  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.locator('.mermaid-diagram svg').first()).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('.mermaid-diagram svg').first()).toContainText('Works');
  await expect(page.locator('.mermaid-diagram')).toHaveCount(1);

  // The fenced source stays in the DOM (hidden) so Copy still works.
  const source = page.locator('.code-block code.language-mermaid');
  await expect(source).toHaveCount(1);
  expect(await source.textContent()).toContain('A[Start] --> B{Works}');
  await expect(page.locator('.code-block pre')).toBeHidden();
});

test('keeps invalid diagrams as code with an error badge', async ({ page }) => {
  await page.goto('/');
  await replaceSource(page, '```mermaid\nthis is not a diagram\n```\n');

  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.locator('.code-block[data-mermaid-error]')).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('.code-block pre')).toBeVisible();
});

test('renders embedded images and data urls', async ({ page }) => {
  await page.goto('/');
  await replaceSource(
    page,
    '# Media\n\n![pixel](data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==)\n',
  );

  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  const image = page.locator('.preview-prose img');
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute('alt', 'pixel');
  await expect(image).toHaveAttribute('loading', 'lazy');
});

test('switches between light and dark themes', async ({ page }) => {
  await page.goto('/');
  const root = page.locator('html');
  const toggle = page
    .getByRole('button', { name: 'Switch light or dark theme' })
    .or(page.getByRole('button', { name: /^Theme:/ }));

  await openMenu(page);
  await toggle.click();
  await expect(root).toHaveAttribute('data-theme', 'dark');

  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'dark');

  await openMenu(page);
  await toggle.click();
  await expect(root).toHaveAttribute('data-theme', 'light');
});

test('renders a diagram when the fence language is capitalized', async ({ page }) => {
  await page.goto('/');
  const source = page.locator('.cm-content');
  await source.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText('```Mermaid\nflowchart LR\n  A --> B\n```\n');
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.locator('.mermaid-diagram svg').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.code-block[data-mermaid-error]')).toHaveCount(0);
});
