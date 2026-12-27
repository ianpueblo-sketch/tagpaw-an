import { expect, test } from '@playwright/test';
import { mock } from './mock';

const MEMBER = ['/dashboard', '/dashboard/applications', '/dashboard/saved', '/dashboard/reports', '/dashboard/volunteer', '/dashboard/support', '/quiz', '/results', '/apply/p1'];
const ADMIN = ['/admin', '/admin/map', '/admin/pets', '/admin/adoptions', '/admin/volunteers', '/admin/donations', '/admin/users', '/admin/archive', '/admin/audit'];
const at = (p) => new RegExp(`#${p}$`);

test('a visitor is sent to sign in from every private page', async ({ page }) => {
  await mock(page);
  for (const p of [...MEMBER, '/rescuer', ...ADMIN]) { await page.goto('about:blank'); await page.goto(`/#${p}`); await expect(page, p).toHaveURL(at('/signin')); }
});
test('a visitor can open the public pages', async ({ page }) => {
  await mock(page);
  for (const p of ['/', '/about', '/volunteer', '/report', '/track', '/signin', '/signup', '/forgot']) { await page.goto('about:blank'); await page.goto(`/#${p}`); await expect(page.locator('h1, h2').first(), p).toBeVisible(); await expect(page).toHaveURL(at(p)); }
});
test('a member cannot open the rescuer or administrator pages', async ({ page }) => {
  const calls = await mock(page, { as: 'member' });
  for (const p of ['/rescuer', ...ADMIN]) { await page.goto('about:blank'); await page.goto(`/#${p}`); await expect(page, p).toHaveURL(at('/dashboard')); }
  expect(calls.filter((c) => /audit_log|pet_medical_records/.test(c.path))).toEqual([]); // no private data was even asked for
});
test('a rescuer opens dispatches but not the administrator pages', async ({ page }) => {
  await mock(page, { as: 'rescuer' });
  await page.goto('/#/rescuer'); await expect(page.getByRole('heading', { name: 'Dispatches', exact: true })).toBeVisible();
  for (const p of ADMIN) { await page.goto('about:blank'); await page.goto(`/#${p}`); await expect(page, p).toHaveURL(at('/dashboard')); }
});
test('the administrator opens every administrator page and not the member or rescuer pages', async ({ page }) => {
  await mock(page, { as: 'admin' });
  for (const p of ADMIN) { await page.goto('about:blank'); await page.goto(`/#${p}`); await expect(page.locator('h1').first(), p).toBeVisible(); await expect(page).toHaveURL(at(p)); }
  for (const p of ['/dashboard', '/rescuer', '/quiz']) { await page.goto('about:blank'); await page.goto(`/#${p}`); await expect(page, p).toHaveURL(at('/admin')); }
});
test('a deactivated account sees a message and no data', async ({ page }) => {
  await mock(page, { as: 'off' });
  for (const p of ['/dashboard', '/quiz', '/admin']) { await page.goto('about:blank'); await page.goto(`/#${p}`); await expect(page.getByText('This account is deactivated.').first(), p).toBeVisible(); }
});
