import type { Page } from '@playwright/test';

/** Opens the phone menu; a no-op on desktop where the sidebar rail is always visible. */
export const openMenu = async (page: Page) => {
  const width = page.viewportSize()?.width ?? 1280;
  if (width >= 900) return;
  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  await menu.waitFor();
  if ((await menu.getAttribute('aria-expanded')) === 'false') await menu.click();
};

/** Expands a Files / Edit / Export / Help section on both the desktop rail and the phone menu. */
export const openSection = async (page: Page, name: 'Files' | 'Edit' | 'Export' | 'Help') => {
  await openMenu(page);
  const section = page.getByRole('button', { name, exact: true });
  if ((await section.getAttribute('aria-expanded')) === 'false') await section.click();
};
