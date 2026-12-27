import { expect, test } from '@playwright/test';
import { mock } from './mock';

test('empty rows say what to do next, and each row opens its page', async ({ page }) => {
  await mock(page, { as: 'member' }); await page.goto('/#/dashboard');
  const rows = page.locator('.countrow'); await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText('None yet. Browse pets'); await expect(rows.nth(1)).toContainText('None yet. Tap the heart'); await expect(rows.nth(2)).toContainText('None yet. If you see a stray');
  await expect(page.locator('.countrow .num')).toHaveCount(0);
  for (const [i, path] of [[0, 'applications'], [1, 'saved'], [2, 'reports']]) { await page.goto('/#/dashboard'); await rows.nth(i).focus(); await page.keyboard.press('Enter'); await expect(page).toHaveURL(new RegExp(`#/dashboard/${path}$`)); }
});
test('a count shows on its row', async ({ page }) => {
  await mock(page, { as: 'member', reports: [{}, { status: 'Ongoing' }] }); await page.goto('/#/dashboard');
  await expect(page.locator('.countrow').nth(2)).toContainText('1 awaiting review · 1 reviewed'); await expect(page.locator('.countrow .num')).toHaveText('2');
});
test('donation totals count Verified and Pending only, and hide when there are none', async ({ page }) => {
  const line = page.getByText(/received ·/);
  await mock(page, { as: 'member', donations: [{ amount: 1000, status: 'Verified' }, { amount: 500, status: 'Verified' }, { amount: 300, status: 'Pending' }, { amount: 9000, status: 'Rejected' }] });
  await page.goto('/#/dashboard/support'); await expect(line).toHaveText('₱1,500 received · ₱300 waiting to be checked · 4 donations');
});
test('no donations: only the message shows', async ({ page }) => {
  await mock(page, { as: 'member' }); await page.goto('/#/dashboard/support');
  await expect(page.getByText('You have not recorded a donation yet.')).toBeVisible(); await expect(page.getByText(/received ·/)).toHaveCount(0);
});
test('headings use Baloo 2, the rest uses Public Sans, and nothing comes from another site', async ({ page }) => {
  const outside = []; page.on('request', (r) => { if (/fonts\.g/.test(r.url())) outside.push(r.url()); });
  await mock(page); await page.goto('/#/signin'); await page.evaluate(() => document.fonts.ready);
  const font = (s) => page.locator(s).first().evaluate((e) => getComputedStyle(e).fontFamily);
  expect(await font('h1')).toContain('Baloo 2'); for (const s of ['p', 'button', 'input']) expect(await font(s)).toContain('Public Sans');
  const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')));
  expect(loaded).toContain('Baloo 2'); expect(loaded).toContain('Public Sans'); expect(outside).toEqual([]);
});
