import { test, expect } from '@playwright/test';

// The Library flyout's Dock to Left / Right adds it as a tab beside what that side panel already shows.
test('docking the Library beside docked content adds a tab instead of replacing it', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  // Something docked on the left first: the Grab Item sample content
  const pill = page.getByText('Grab Item', { exact: true });
  const rect = (await pill.boundingBox())!;
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.mouse.move(100, 400, { steps: 15 });
  await page.mouse.up();
  await page.waitForTimeout(500);

  await page.getByRole('button', { name: 'Open Library or drag to dock in a side panel', exact: true }).click();
  await page.locator('button[aria-label="Dock Library to Left"]').click();
  await page.waitForTimeout(500);

  const leftTabs = page.locator('.primary-side-panel-left [role="tab"].tree-folder-tab');
  await expect(leftTabs).toHaveCount(2);
  await expect(page.locator('.primary-side-panel-left .tree-header-title')).toHaveText('LIBRARY');

  // The Library is the only header tree: no Items, Collections or Templates tabs
  for (const name of ['Items', 'Collections', 'Templates']) {
    await expect(page.getByRole('button', { name: `Open ${name} or drag to dock in a side panel`, exact: true })).toHaveCount(0);
  }
});
