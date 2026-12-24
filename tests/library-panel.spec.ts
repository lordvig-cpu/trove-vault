import { test, expect, type Page } from '@playwright/test';

/** Drags a header tab (or the Grab Item pill) onto a side of the workspace. */
async function dragTo(page: Page, handle: ReturnType<Page['locator']>, side: 'left' | 'right') {
  const rect = (await handle.boundingBox())!;
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.mouse.move(side === 'left' ? 100 : 1180, 400, { steps: 15 });
  await expect(page.locator('.dock-drop-overlay')).toBeVisible();
  await page.mouse.up();
  await expect(page.locator('.dock-drop-overlay')).toHaveCount(0);
}

// Item rows carry data-tree-item-id; group rows data-library-key (UnifiedTree.tsx)
const libraryTab = (page: Page) =>
  page.getByRole('button', { name: 'Open Library or drag to dock in a side panel', exact: true });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('uc_animations_enabled', 'false'));
  await page.route('**/rest/v1/**', route => {
    const url = new URL(route.request().url());
    const table = url.pathname.split('/').pop();
    if (route.request().method() !== 'GET') return route.fulfill({ status: 204, body: '' });
    const data = table === 'collections' ? [
      { id: 1, name: 'Games', parent_id: null },
      { id: 2, name: 'Favorites', parent_id: 1 },
    ] : table === 'items' ? [
      { id: 1, name: 'Board game', parent_id: null, template_id: 5, attributes: {} },
      { id: 2, name: 'Expansion pack', parent_id: 1, template_id: 5, attributes: {} },
      { id: 3, name: 'Standalone item', parent_id: null, attributes: {} },
    ] : table === 'item_templates' ? [
      { id: 5, name: 'Board Games', icon: '🎲', description: null, layout_config: null, is_system_preset: false },
    ] : table === 'item_collections' ? [{ item_id: 1, collection_id: 2 }] : [];
    return route.fulfill({ json: Number(url.searchParams.get('offset') ?? 0) ? [] : data });
  });
  await page.goto('/');
});

test('the Library groups by collection, then template, and the Group by pulldown regroups it', async ({ page }) => {
  await libraryTab(page).click();
  const flyout = page.locator('aside.nav-flyout-menu');
  const keys = () => flyout.locator('[data-library-key]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-library-key')));
  await expect(flyout.locator('[data-tree-item-id="2"]')).toBeVisible();
  expect(await keys()).toEqual(['c1/', 'c2/', 'c2/t5', 'nc/', 'nc/u']);

  const groupBy = flyout.getByRole('combobox', { name: 'Group the Library by' });
  await groupBy.selectOption('template');
  await expect.poll(keys).toEqual(['t5', 'u']);
  await groupBy.selectOption('none');
  await expect.poll(keys).toEqual([]);
  await expect(flyout.locator('[data-tree-item-id="3"]')).toBeVisible();

  // The choice is remembered
  await page.reload();
  await libraryTab(page).click();
  await expect(page.locator('aside.nav-flyout-menu').getByRole('combobox', { name: 'Group the Library by' })).toHaveValue('none');
});

test('a collection filter narrows the Library to that collection', async ({ page }) => {
  await libraryTab(page).click();
  const flyout = page.locator('aside.nav-flyout-menu');
  await expect(flyout.locator('[data-tree-item-id="3"]')).toBeVisible();
  await flyout.getByRole('button', { name: 'Advanced Search & Filters', exact: true }).click();
  const filterMenu = page.locator('.searchMenuShell:not([inert])');
  // Every collection starts checked (show all): leave only Favorites
  await filterMenu.getByRole('checkbox', { name: 'Games', exact: true }).uncheck();
  await expect(filterMenu.getByRole('checkbox', { name: 'Favorites', exact: true })).toBeChecked();
  await expect(flyout.locator('[data-tree-item-id="3"]')).toHaveCount(0);
  await expect(flyout.locator('[data-tree-item-id="1"]')).toBeVisible();
});

test('item and template group gears open their own menus', async ({ page }) => {
  await libraryTab(page).click();
  const flyout = page.locator('aside.nav-flyout-menu');
  const menu = page.locator('[data-tree-menu]:not([inert])');

  const item = flyout.locator('[data-tree-item-id="2"]');
  await item.hover();
  await item.getByRole('button', { name: 'Open actions' }).first().hover();
  await expect(menu.getByRole('button', { name: /Add child item/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);

  const group = flyout.locator('[data-library-key="c2/t5"]');
  await group.hover();
  await group.getByRole('button', { name: 'Open actions' }).first().hover();
  await expect(menu.getByRole('button', { name: /Edit template/ })).toBeVisible();
  await expect(menu.locator('input')).toHaveValue('Board Games');
});

test('the Library flyout stays interactive beside a pinned side panel and supports header dragging', async ({ page }) => {
  await dragTo(page, page.getByText('Grab Item', { exact: true }), 'left');
  await page.getByRole('button', { name: 'Pin Left Side Panel', exact: true }).click();
  await libraryTab(page).click();
  const flyout = page.locator('aside.nav-flyout-menu');
  const collection = flyout.getByRole('button', { name: 'Games', exact: true });
  await collection.locator('..').getByRole('button', { name: 'Open actions' }).hover();
  const menu = page.locator('[data-tree-menu]:not([inert])');
  await expect(menu).toHaveCSS('z-index', '70');
  // its name is edited in its Properties, under its action bar (there is no Rename action, and no tabs)
  await expect(menu.getByRole('toolbar', { name: 'Actions' })).toBeVisible();
  await expect(menu.locator('input')).toHaveValue('Games');
  // one Escape closes the menu (a second would close the flyout itself)
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await dragTo(page, flyout.locator('.tree-header-toolbar .tree-header-title'), 'right');
  await expect(page.getByRole('button', { name: 'Library is already docked in the right side panel' })).toBeVisible();
  await expect(flyout).toHaveCount(0);
});
