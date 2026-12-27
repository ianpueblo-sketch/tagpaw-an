import { expect, test } from '@playwright/test';
import { mock } from './mock';

const reports = Array.from({ length: 16 }, (_, i) => ({ animal_type: i % 4 ? 'Dog' : 'Cat', status: ['Reported', 'Dispatched', 'Ongoing', 'Rescued'][i % 4], barangay: i % 2 ? 'Lagao' : 'Bula', lat: 6.11 + i * 0.002 }));
const box = (page, s) => page.locator(s).boundingBox();
const open = async (page, width, height) => { await page.setViewportSize({ width, height }); await mock(page, { as: 'admin', reports }); await page.goto('/#/admin/map'); await expect(page.locator('.item')).toHaveCount(16); };

test('computer: filters on top, then the map and the list at the same height', async ({ page }) => {
  await open(page, 1440, 900);
  const bar = await box(page, '.hotbar'), map = await box(page, '.hot .map'), list = await box(page, '.hotlist > .card');
  expect(bar.y + bar.height).toBeLessThan(map.y); expect(map.height).toBeGreaterThanOrEqual(479);
  expect(Math.abs(map.y - list.y)).toBeLessThan(2); expect(Math.abs(map.height - list.height)).toBeLessThan(2);
  await page.locator('.hotrows').evaluate((e) => e.scrollTo(0, 9999)); // the title and the count stay while the list scrolls
  await expect(page.getByRole('heading', { name: 'Incident list' })).toBeInViewport(); await expect(page.getByText('16 of 16 shown')).toBeInViewport();
});
test('the filters change the pins and the list together, and can be cleared', async ({ page }) => {
  await open(page, 1440, 900); const pins = page.locator('.hot .map path.leaflet-interactive');
  await expect(pins).toHaveCount(16);
  await page.getByLabel('Animal type').selectOption('Cat'); await expect(page.locator('.item')).toHaveCount(4); await expect(pins).toHaveCount(4); await expect(page.getByText('4 of 16 shown')).toBeVisible();
  await page.getByLabel('Status').selectOption('Rescued'); await expect(page.getByText('No incident matches these filters.')).toBeVisible(); await expect(pins).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear filters' }).click(); await expect(page.locator('.item')).toHaveCount(16); await expect(pins).toHaveCount(16);
});
test('phone: two filter columns, a short map, and no sideways or inner scrolling', async ({ page }) => {
  await open(page, 375, 812);
  expect((await box(page, '.hot .map')).height).toBeCloseTo(320, 0);
  expect(await page.locator('.hotbar select').evaluateAll((all) => new Set(all.map((e) => Math.round(e.getBoundingClientRect().x))).size)).toBe(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(await page.locator('.hotrows').evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0);
});
test('the map draws again when its box changes size', async ({ page }) => {
  let tiles = 0; await open(page, 700, 900);
  await page.route(/tile\.openstreetmap\.org/, (r) => { tiles++; return r.abort(); });
  await page.setViewportSize({ width: 1800, height: 1100 });
  await expect.poll(() => tiles).toBeGreaterThan(0); // tiles for the new area were asked for
});
