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

test('cleans AI output from the Edit section', async ({ page }) => {
  await page.goto('/');
  await replaceSource(page, 'Sure! Here is the document:\n\n### Title\n\n- one\n    - two\n');

  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByRole('button', { name: 'Clean AI output' }).click();
  await expect(page.getByRole('dialog', { name: 'Clean AI output' })).toBeVisible();
  await page.getByRole('button', { name: 'Apply changes' }).click();

  await expect(page.locator('.cm-content')).toContainText('# Title');
  await expect(page.locator('.cm-content')).not.toContainText('Sure!');
});

test('uses activity sections with the keyboard and restores focus', async ({ page }) => {
  await page.goto('/');
  const exportSection = page.getByRole('button', { name: 'Export', exact: true });
  await exportSection.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Export', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Copy as Markdown' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(exportSection).toHaveAttribute('aria-expanded', 'false');
  await expect(exportSection).toBeFocused();

  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  await settings.click();
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(settings).toBeFocused();
});

test('explains a toolbar action on keyboard focus and dismisses the tooltip', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.cm-content')).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'New', exact: true })).toBeFocused();
  const tooltip = page.getByRole('tooltip');
  await expect(tooltip).toHaveText('Start a blank Markdown document');
  await page.keyboard.press('Escape');
  await expect(tooltip).toBeHidden();
});

test('shows action hints on mouse hover without activating them', async ({ page }) => {
  await page.goto('/');
  const open = page.getByRole('button', { name: 'Open', exact: true });
  await open.hover();
  await expect(page.getByRole('tooltip')).toHaveText(
    'Open a Markdown or HTML file from this device',
  );
  await page.getByRole('button', { name: 'Paste', exact: true }).hover();
  await expect(page.getByRole('tooltip')).toHaveText('Create a new document from clipboard text');
  await expect(page.locator('.cm-content')).toContainText('Welcome to Sintaks.dev Editor');
});

test('opens the welcome guide without overwriting an edited copy', async ({ page }) => {
  await page.goto('/');
  await replaceSource(page, '# My edited welcome');
  const files = page.getByRole('button', { name: 'Files', exact: true });
  await files.click();
  await page.getByRole('button', { name: 'Open welcome guide' }).click();
  await expect(page.locator('.cm-content')).toContainText('Welcome to Sintaks.dev Editor');
  if ((await files.getAttribute('aria-expanded')) === 'false') await files.click();
  await page.getByRole('button', { name: 'Manage documents' }).click();
  await expect(page.getByRole('dialog', { name: 'Documents' }).locator('.doc-item')).toHaveCount(2);
  await page.getByRole('button', { name: 'New Markdown', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Documents' })).toBeHidden();
  await expect(page.locator('.cm-content')).toHaveText('');
});

test('opens Find and replace from the source pane', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Find & replace' }).click();
  await expect(page.locator('.cm-panel input[name="search"]')).toBeFocused();
  await expect(page.locator('.cm-panel input[name="replace"]')).toBeVisible();
});

test('restores the source from before a visual edit', async ({ page }) => {
  await page.goto('/');
  await replaceSource(page, '# Before visual editing');
  await page.getByRole('button', { name: 'Visual', exact: true }).click();
  const visual = page.getByLabel('Markdown rich text editor');
  await expect(visual).toContainText('Before visual editing');
  await visual.press('ControlOrMeta+a');
  await page.keyboard.insertText('Visual changes');
  await expect(visual).toContainText('Visual changes');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Restore pre-edit source' }).click();
  await page.getByRole('button', { name: 'Source', exact: true }).click();
  await expect(page.locator('.cm-content')).toContainText('# Before visual editing');
});

test('looks up and inserts Markdown syntax from the helper', async ({ page }) => {
  await page.goto('/');
  const source = page.locator('.cm-content');
  await source.click();
  await page.keyboard.press('ControlOrMeta+End');

  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByRole('button', { name: 'Markdown syntax help' }).click();
  const dialog = page.getByRole('dialog', { name: 'Markdown help' });
  await expect(dialog).toBeVisible();

  await dialog.getByLabel('Find Markdown syntax').fill('table');
  await expect(dialog.locator('.md-help__row')).toHaveCount(1);
  await dialog.getByRole('button', { name: 'Insert Table' }).click();
  await expect(dialog).toBeHidden();
  await expect(source).toContainText('| Column | Column |');

  await page.getByRole('button', { name: 'Markdown syntax help' }).click();
  await page
    .getByRole('dialog', { name: 'Markdown help' })
    .getByLabel('Find Markdown syntax')
    .fill('mermaid');
  await page
    .getByRole('dialog', { name: 'Markdown help' })
    .getByRole('button', { name: 'Insert Mermaid diagram' })
    .click();
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.locator('.preview-prose .mermaid-diagram svg').first()).toBeVisible({
    timeout: 20_000,
  });
});

test('hides the Markdown helper for HTML documents', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const panel = page.locator('#activity-panel');
  await expect(panel.getByRole('button', { name: 'Markdown syntax help' })).toBeVisible();
  await page.getByRole('button', { name: 'Files', exact: true }).click();
  await page.getByRole('button', { name: 'New HTML document' }).click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(panel.getByRole('button', { name: 'Markdown syntax help' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Syntax help', exact: true })).toHaveCount(0);
});

test('shows the official mark with editor stacked under the wordmark', async ({ page }) => {
  await page.goto('/');
  const brand = page.getByRole('img', { name: 'Sintaks.dev Editor' });
  await expect(brand).toBeVisible();
  await expect(brand.locator('.toolbar__wordmark')).toHaveText('Sintaks.dev');
  await expect(brand.locator('.toolbar__product')).toHaveText('editor');
  await expect(brand.locator('svg.logo-mark')).toHaveCount(1);
});

test('uses Plus Jakarta Sans by default and keeps monospace as an option', async ({ page }) => {
  await page.goto('/');
  const sourceFont = await page
    .locator('.cm-content')
    .evaluate((node) => getComputedStyle(node).fontFamily);
  expect(sourceFont).toContain('Plus Jakarta Sans');
  await expect(page.locator('.toolbar')).toHaveCSS('font-family', /Plus Jakarta Sans/);

  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Editor font').selectOption('mono');
  await page.getByRole('button', { name: 'Done' }).click();

  await expect(page.locator('.cm-content')).toHaveCSS('font-family', /ui-monospace|SFMono|Menlo/);
  await expect(page.locator('.toolbar')).toHaveCSS('font-family', /Plus Jakarta Sans/);

  await page.getByRole('button', { name: 'Visual', exact: true }).click();
  await expect(page.getByLabel('Markdown rich text editor')).toHaveCSS(
    'font-family',
    /ui-monospace|SFMono|Menlo/,
  );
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
