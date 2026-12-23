import { expect, test, type Page } from '@playwright/test';
import { openMenu, openSection } from './helpers';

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
  await expect(page.locator('.cm-content')).toContainText('Welcome to Sintaks.dev Markdown Editor');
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

test('downloads a copy from the Export section', async ({ page }) => {
  await page.goto('/');
  await replaceSource(page, '# Download me\n');

  const downloadPromise = page.waitForEvent('download');
  await openSection(page, 'Export');
  await page.getByRole('button', { name: 'Download copy' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.md$/);
});

test('offers format choices in the Export section for Markdown only', async ({ page }) => {
  await page.goto('/');
  await openSection(page, 'Export');
  const panel = page.locator('#activity-panel');
  await expect(panel.getByRole('button', { name: 'Download copy' })).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Export standalone HTML' })).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Print / Save as PDF' })).toBeVisible();

  await openSection(page, 'Files');
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await openSection(page, 'Edit');
  await page.getByRole('button', { name: 'Treat source as HTML' }).click();
  await openSection(page, 'Export');
  await expect(panel.getByRole('button', { name: 'Download copy' })).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Export standalone HTML' })).toHaveCount(0);
});

test('undoes and redoes from the editor bar', async ({ page }) => {
  await page.goto('/');
  const source = page.locator('.cm-content');
  await replaceSource(page, 'first');
  await expect(source).toHaveText('first');
  const bar = page.getByRole('group', { name: 'Markdown formatting' });
  const buttons = bar.getByRole('button');
  await expect(buttons.nth(0)).toHaveAccessibleName('Undo');
  await expect(buttons.nth(1)).toHaveAccessibleName('Redo');
  await expect(buttons.nth(2)).toHaveAccessibleName('Bold');
  await bar.getByRole('button', { name: 'Undo' }).click();
  await expect(source).not.toHaveText('first');
  await bar.getByRole('button', { name: 'Redo' }).click();
  await expect(source).toHaveText('first');
});

test('keeps the source and visual toolbars on the same line in split view', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'split view is desktop only');
  await page.goto('/');
  await page.getByRole('button', { name: 'Split', exact: true }).click();
  const sourceHead = page.locator('.pane').first().locator('.pane__head');
  const visualHead = page.locator('.pane').nth(1).locator('.pane__head');
  const sourceBar = page.getByRole('group', { name: 'Markdown formatting' });
  const visualBar = page.getByRole('group', { name: 'Text formatting' });
  const [a, b, c, d] = await Promise.all(
    [sourceHead, visualHead, sourceBar, visualBar].map(async (locator) =>
      locator.evaluate((node) => {
        const rect = node.getBoundingClientRect();
        return { top: Math.round(rect.top), height: Math.round(rect.height) };
      }),
    ),
  );
  expect(a).toEqual(b);
  expect(c).toEqual(d);
});

test('formats the selection from the source toolbar', async ({ page }) => {
  await page.goto('/');
  const source = page.locator('.cm-content');
  await source.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText('hello');
  await page.keyboard.press('ControlOrMeta+a');
  await page
    .getByRole('group', { name: 'Markdown formatting' })
    .getByRole('button', { name: 'Bold' })
    .click();
  await expect(source).toContainText('**hello**');
});

test('cleans AI output from the Edit section', async ({ page }) => {
  await page.goto('/');
  await replaceSource(page, 'Sure! Here is the document:\n\n### Title\n\n- one\n    - two\n');

  await openSection(page, 'Edit');
  await page.getByRole('button', { name: 'Clean AI output' }).click();
  await expect(page.getByRole('dialog', { name: 'Clean AI output' })).toBeVisible();
  await page.getByRole('button', { name: 'Apply changes' }).click();

  await expect(page.locator('.cm-content')).toContainText('# Title');
  await expect(page.locator('.cm-content')).not.toContainText('Sure!');
});

test('uses activity sections with the keyboard and restores focus', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard rail navigation is desktop only');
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

test('explains a sidebar action on keyboard focus and dismisses the tooltip', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'tooltips are for pointer and keyboard users on desktop');
  await page.goto('/');
  await expect(page.locator('.cm-content')).toBeVisible();
  const files = page.getByRole('button', { name: 'Files', exact: true });
  await files.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Files', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'New', exact: true })).toBeFocused();
  const tooltip = page.getByRole('tooltip');
  await expect(tooltip).toHaveText('Start a blank Markdown document');
  await page.keyboard.press('Escape');
  await expect(tooltip).toBeHidden();
});

test('shows action hints on mouse hover without activating them', async ({ page, isMobile }) => {
  test.skip(isMobile, 'hover hints are desktop only');
  await page.goto('/');
  await openSection(page, 'Files');
  await page.getByRole('button', { name: 'Open', exact: true }).hover();
  await expect(page.getByRole('tooltip')).toHaveText(
    'Open a Markdown or HTML file from this device',
  );
  await page.getByRole('button', { name: 'Paste at cursor' }).hover();
  await expect(page.getByRole('tooltip')).toHaveText('Paste clipboard content into the document');
  await expect(page.locator('.cm-content')).toContainText('Welcome to Sintaks.dev Markdown Editor');
});

test('opens the welcome guide without overwriting an edited copy', async ({ page }) => {
  await page.goto('/');
  await replaceSource(page, '# My edited welcome');
  await openSection(page, 'Files');
  await page.getByRole('button', { name: 'Open welcome guide' }).click();
  await expect(page.locator('.cm-content')).toContainText('Welcome to Sintaks.dev Markdown Editor');
  await openSection(page, 'Files');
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

test('mirrors a visual divider into the source from the toolbar and the context menu', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'split view is desktop only');
  await page.goto('/');
  await page.getByRole('button', { name: 'Split', exact: true }).click();
  await replaceSource(page, 'alpha\n\nbeta');

  const source = page.locator('.cm-content');
  const dividerLines = source.locator('.cm-line').filter({ hasText: /^---$/ });
  const visual = page.getByLabel('Markdown rich text editor');
  await expect(visual).toContainText('beta');

  await visual.click();
  await page.keyboard.press('ControlOrMeta+End');
  await page
    .getByRole('group', { name: 'Text formatting' })
    .getByRole('button', { name: 'Horizontal rule' })
    .click();
  await expect(dividerLines).toHaveCount(1);

  await visual.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Divider' }).click();
  await expect(dividerLines).toHaveCount(2);
});

test('mirrors visual formatting commands that steal focus into the source', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'split view is desktop only');
  await page.goto('/');
  await page.getByRole('button', { name: 'Split', exact: true }).click();
  await replaceSource(page, 'alpha beta');

  const source = page.locator('.cm-content');
  const visual = page.getByLabel('Markdown rich text editor');
  await expect(visual).toContainText('alpha beta');

  await visual.click();
  await page.keyboard.press('ControlOrMeta+a');
  await visual.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Bold' }).click();
  await expect(source).toContainText('**alpha beta**');
});

test('looks up and inserts Markdown syntax from the helper', async ({ page }) => {
  await page.goto('/');
  const source = page.locator('.cm-content');
  await source.click();
  await page.keyboard.press('ControlOrMeta+End');

  await openSection(page, 'Edit');
  await page.getByRole('button', { name: 'Markdown syntax help' }).click();
  const dialog = page.getByRole('dialog', { name: 'Markdown help' });
  await expect(dialog).toBeVisible();

  await dialog.getByLabel('Find Markdown syntax').fill('table');
  await expect(dialog.locator('.md-help__row')).toHaveCount(1);
  await dialog.getByRole('button', { name: 'Insert Table' }).click();
  await expect(dialog).toBeHidden();
  await expect(source).toContainText('| Column | Column |');

  await openSection(page, 'Edit');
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
  await openSection(page, 'Edit');
  const panel = page.locator('#activity-panel');
  await expect(panel.getByRole('button', { name: 'Markdown syntax help' })).toBeVisible();
  await openSection(page, 'Files');
  await page.getByRole('button', { name: 'New HTML document' }).click();
  await openSection(page, 'Edit');
  await expect(panel.getByRole('button', { name: 'Markdown syntax help' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Syntax help', exact: true })).toHaveCount(0);
});

test('shows the generated logo lockup with the product line under the wordmark', async ({
  page,
}) => {
  await page.goto('/');
  await openMenu(page);
  const brand = page.getByRole('img', { name: 'Markdown.ai.id by Sintaks.dev' }).first();
  await expect(brand).toBeVisible();
  const lockup = page.locator('.logo--full svg');
  await expect(lockup).toHaveCount(1);
  await expect(lockup.locator('text')).toHaveText(['Markdown.ai.id', 'by Sintaks.dev']);
  await expect(lockup).toHaveAttribute('viewBox', '0 0 372 80');
  const wordmark = await lockup
    .locator('text', { hasText: 'Markdown.ai.id' })
    .evaluate((node) => {
      const box = (node as SVGGraphicsElement).getBBox();
      return { x: box.x, y: box.y, width: box.width, height: box.height };
    });
  const byline = await lockup
    .locator('text', { hasText: 'by Sintaks.dev' })
    .evaluate((node) => {
      const box = (node as SVGGraphicsElement).getBBox();
      return { x: box.x, y: box.y, width: box.width, height: box.height };
    });
  expect(wordmark.width).toBeGreaterThan(200);
  expect(byline.y).toBeGreaterThan(wordmark.y + wordmark.height * 0.5);
  expect(byline.x + byline.width).toBeGreaterThan(wordmark.x + wordmark.width * 0.6);
});

test('serves the sintaks.dev favicon and links it from the document', async ({ page, request }) => {
  await page.goto('/');
  const icon = page.locator('link[rel="icon"]');
  await expect(icon).toHaveAttribute('href', '/favicon.svg');
  const response = await request.get('/favicon.svg');
  expect(response.ok()).toBe(true);
  const body = await response.text();
  expect(body).toContain('#0052be');
  expect(body).toContain('rx="14"');
});

test('offers donation links that open in a new tab', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.cm-content')).toBeVisible();
  await openMenu(page);
  await page.getByRole('button', { name: 'Support this project' }).click();
  const dialog = page.getByRole('dialog', { name: 'Support this project' });
  await expect(dialog).toBeVisible();
  const platforms: [string, string][] = [
    ['GitHub Sponsors', 'https://github.com/sponsors/sintaksdev'],
    ['Ko-fi', 'https://ko-fi.com/rendieka'],
    ['Trakteer', 'https://trakteer.id/rendi_eka4'],
    ['Saweria', 'https://saweria.co/rendies'],
  ];
  for (const [name, href] of platforms) {
    const link = dialog.getByRole('link', { name });
    await expect(link).toHaveAttribute('href', href);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
});

test('lists the editor shortcuts and leaves browser keys alone', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.cm-content')).toBeVisible();
  await page.keyboard.press('Alt+Shift+K');
  const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Save a copy of the document');
  await expect(dialog).toContainText('Ctrl/Cmd+O stays with the browser');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  // Browser-owned keys must reach the browser: the app never prevents them.
  const browserKeys = [
    { key: 'n', code: 'KeyN', ctrlKey: true },
    { key: 'o', code: 'KeyO', ctrlKey: true },
    { key: 't', code: 'KeyT', ctrlKey: true },
    { key: 'w', code: 'KeyW', ctrlKey: true },
    { key: 'p', code: 'KeyP', ctrlKey: true },
    { key: 'N', code: 'KeyN', ctrlKey: true, shiftKey: true },
    { key: 'O', code: 'KeyO', ctrlKey: true, shiftKey: true },
    { key: 'E', code: 'KeyE', ctrlKey: true, shiftKey: true },
    { key: 'M', code: 'KeyM', ctrlKey: true, shiftKey: true },
  ];
  const prevented = await page.evaluate((keys) => {
    return keys.map((init) => {
      const event = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    });
  }, browserKeys);
  expect(prevented.every((value) => value === false)).toBe(true);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('runs app shortcuts that avoid browser keys', async ({ page, isMobile }) => {
  await page.goto('/');
  await expect(page.locator('.cm-content')).toBeVisible();
  await page.keyboard.press('Alt+Shift+N');
  await expect(page.locator('.doc-name')).toHaveValue('untitled.md');

  await page.keyboard.press('Alt+Shift+E');
  if (isMobile) {
    await expect(page.getByRole('button', { name: 'Menu', exact: true })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await expect(page.getByRole('button', { name: 'Close menu' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Menu', exact: true })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  } else {
    const exportTab = page.getByRole('button', { name: 'Export', exact: true });
    await expect(exportTab).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(exportTab).toHaveAttribute('aria-expanded', 'false');
  }

  await page.keyboard.press('Alt+Shift+M');
  await expect(page.getByRole('dialog', { name: 'Markdown help' })).toBeVisible();
});

test('keeps editor formatting shortcuts working and out of text fields', async ({ page }) => {
  await page.goto('/');
  const source = page.locator('.cm-content');
  await source.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText('hello');
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('ControlOrMeta+b');
  await expect(source).toContainText('**hello**');

  const name = page.locator('.doc-name');
  await name.click();
  await page.keyboard.press('ControlOrMeta+b');
  await expect(source).toContainText('**hello**');
  await expect(name).toHaveValue('welcome.md');
});

test('uses Plus Jakarta Sans by default and keeps monospace as an option', async ({ page }) => {
  await page.goto('/');
  const sourceFont = await page
    .locator('.cm-content')
    .evaluate((node) => getComputedStyle(node).fontFamily);
  expect(sourceFont).toContain('Plus Jakarta Sans');
  await expect(page.locator('.toolbar')).toHaveCSS('font-family', /Plus Jakarta Sans/);

  await openMenu(page);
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
