import { expect, test, type Page } from '@playwright/test';
import { openMenu } from './helpers';

interface SchemaNode {
  '@type'?: string | string[];
  '@id'?: string;
  name?: string;
  logo?: { url?: string };
  mainEntity?: { name?: string }[];
  step?: { text?: string }[];
}

const readGraph = async (page: Page) =>
  page.evaluate(() => {
    const script = document.querySelector<HTMLScriptElement>(
      'script[type="application/ld+json"]',
    );
    return script?.textContent ?? '';
  });

const typesOf = (nodes: SchemaNode[]): string[] =>
  nodes.flatMap((node) => (Array.isArray(node['@type']) ? node['@type'] : [node['@type'] ?? '']));

test('keeps the page title and description within the search snippet limits', async ({ page }) => {
  await page.goto('/');

  const title = await page.title();
  expect(title.length).toBeGreaterThanOrEqual(10);
  expect(title.length).toBeLessThanOrEqual(70);

  const description = await page
    .locator('meta[name="description"]')
    .getAttribute('content')
    .then((value) => value ?? '');
  expect(description.length).toBeGreaterThanOrEqual(50);
  expect(description.length).toBeLessThanOrEqual(200);
});

test('publishes an Organization, WebPage, WebApplication, FAQPage and HowTo graph', async ({
  page,
}) => {
  await page.goto('/');
  const raw = await readGraph(page);
  expect(raw).not.toBe('');

  const graph = JSON.parse(raw) as { '@graph'?: SchemaNode[] };
  const nodes = graph['@graph'] ?? [];
  expect(nodes.length).toBeGreaterThan(0);

  const types = typesOf(nodes);
  for (const required of [
    'Organization',
    'WebSite',
    'WebPage',
    'WebApplication',
    'FAQPage',
    'HowTo',
  ]) {
    expect(types, `missing ${required} schema`).toContain(required);
  }

  const organization = nodes.find((node) => node['@type'] === 'Organization');
  expect(organization?.name).toBe('Sintaks.dev');
  expect(organization?.logo?.url).toMatch(/^https:\/\/markdown\.ai\.id\/.+\.png$/);

  const faq = nodes.find((node) => node['@type'] === 'FAQPage');
  expect(faq?.mainEntity?.length ?? 0).toBeGreaterThanOrEqual(3);

  const howTo = nodes.find((node) => node['@type'] === 'HowTo');
  expect(howTo?.step?.length ?? 0).toBeGreaterThanOrEqual(3);
});

test('answers every schema FAQ question in the raw HTML and Help dialog', async ({
  page,
  request,
}) => {
  const html = await (await request.get('/')).text();
  await page.goto('/');
  const raw = await readGraph(page);
  const graph = JSON.parse(raw) as { '@graph'?: SchemaNode[] };
  const faq = (graph['@graph'] ?? []).find((node) => node['@type'] === 'FAQPage');
  const questions = (faq?.mainEntity ?? []).map((question) => question.name ?? '');
  expect(questions.length).toBeGreaterThanOrEqual(3);

  for (const question of questions) {
    expect(html, `question missing from raw HTML: ${question}`).toContain(question);
  }

  // The full-viewport editor must not render a scrollable footer below it.
  await expect(page.locator('#about')).toHaveCount(0);

  await openMenu(page);
  await page.getByRole('button', { name: /^Help/ }).click();
  const helpDialog = page.getByRole('dialog', { name: 'Help' });
  await expect(helpDialog).toBeVisible();
  await helpDialog.getByRole('tab', { name: 'FAQ' }).click();
  for (const question of questions) {
    await expect(helpDialog, `question missing from Help FAQ: ${question}`).toContainText(question);
  }

  // Filter narrows the FAQ list.
  await helpDialog.getByLabel('Filter FAQ').fill('offline');
  await expect(helpDialog).toContainText('Does the editor work offline?');
  await expect(helpDialog).not.toContainText('Is markdown.ai.id free to use?');

  // About modal has a backlink to sintaks.dev.
  await helpDialog.getByRole('button', { name: 'About' }).click();
  const aboutDialog = page.getByRole('dialog', { name: 'About Markdown.ai.id' });
  await expect(aboutDialog).toBeVisible();
  await expect(aboutDialog.getByRole('link', { name: 'sintaks.dev' }).first()).toHaveAttribute(
    'href',
    'https://www.sintaks.dev',
  );
});

test('keeps enough raw HTML text for answer engines to quote', async ({ request }) => {
  const html = await (await request.get('/')).text();
  const body = html
    .split('<body>')[1]
    ?.replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ') ?? '';
  const words = body.split(' ').filter((word) => /[a-z0-9]/i.test(word));
  expect(words.length).toBeGreaterThanOrEqual(500);
});

test('publishes an llms.txt summary for answer engines', async ({ request }) => {
  const response = await request.get('/llms.txt');
  expect(response.ok()).toBe(true);
  const body = await response.text();
  expect(body).toContain('# Sintaks.dev Markdown Editor');
  expect(body).toContain('Frequently asked questions');
  expect(body).toContain('https://markdown.ai.id/');
});
