import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { openMenu, openSection } from './helpers';

const seriousViolations = async (page: Page, selector?: string) => {
  const builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']);
  if (selector) builder.include(selector);
  const results = await builder.analyze();
  return results.violations
    .filter((violation) => violation.impact === 'critical' || violation.impact === 'serious')
    .map(
      (violation) =>
        `${violation.id}: ${violation.help} (${violation.nodes.map((node) => node.target.join(' ')).join(', ')})`,
    );
};

test('editor shell has no serious accessibility violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.cm-content')).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);
});

test('preview has no serious accessibility violations', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.locator('.preview-prose')).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);
});

test('settings dialog has no serious accessibility violations', async ({ page }) => {
  await page.goto('/');
  await openMenu(page);
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
  expect(await seriousViolations(page, '[role="dialog"]')).toEqual([]);
});

test('activity sidebar has no serious accessibility violations in dark mode', async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('.cm-content')).toBeVisible();
  if (!isMobile) await expect(page.getByLabel('Markdown rich text editor')).toBeVisible();
  await openSection(page, 'Edit');
  await expect(
    isMobile
      ? page.getByRole('region', { name: 'Edit' })
      : page.getByRole('complementary', { name: 'Edit' }),
  ).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);
});

test('markdown help dialog has no serious accessibility violations', async ({ page }) => {
  await page.goto('/');
  await openSection(page, 'Edit');
  await page.getByRole('button', { name: 'Markdown syntax help' }).click();
  await expect(page.getByRole('dialog', { name: 'Markdown help' })).toBeVisible();
  expect(await seriousViolations(page, '[role="dialog"]')).toEqual([]);
});
