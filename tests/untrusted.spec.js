import { expect, test } from '@playwright/test';
import { toCsv, webLink } from '../src/safe';
import { mock } from './mock';

test('code typed into a report is shown as text and never runs', async ({ page }) => {
  const evil = '<img src=x onerror="window.hacked=1"><script>window.hacked=1</script>';
  await mock(page, { as: 'admin', reports: [{ description: evil, address: evil, photo_url: 'javascript:window.hacked=1' }] });
  await page.goto('/#/admin/map'); await page.locator('.item').first().click();
  await expect(page.locator('.modal').getByText(evil).first()).toBeVisible();
  expect(await page.locator('.modal a[href^="javascript"]').count()).toBe(0);
  expect(await page.evaluate(() => window.hacked)).toBeUndefined();
});
test('only web addresses become links', () => {
  expect(webLink('https://a.ph/x.jpg')).toBe('https://a.ph/x.jpg');
  for (const bad of ['javascript:alert(1)', ' javascript:alert(1)//https://', 'data:text/html,x', '', null]) expect(webLink(bad)).toBeUndefined();
});
test('typed text cannot become a formula in the exported CSV', () => {
  expect(toCsv([{ name: '=HYPERLINK("x")', note: 'a "b", c', n: -5, none: null }])).toBe('name,note,n,none\n"\'=HYPERLINK(""x"")","a ""b"", c","-5",""');
});
