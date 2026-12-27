import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { mock } from './mock';

// Text must be easy to read (WCAG AA) and every button needs a name.
const PAGES = { visitor: ['/', '/about', '/volunteer', '/report', '/track', '/signin', '/signup', '/forgot'], member: ['/dashboard', '/dashboard/applications', '/dashboard/reports', '/quiz'], rescuer: ['/rescuer'], admin: ['/admin', '/admin/map', '/admin/pets', '/admin/users'] };
for (const [who, pages] of Object.entries(PAGES)) {
  test(`text is readable: ${who}`, async ({ page }) => {
    await mock(page, { as: who === 'visitor' ? undefined : who, reports: [{}, { status: 'Ongoing', rescuer_id: 'rescuer' }] });
    for (const p of pages) {
      await page.goto('about:blank'); await page.goto(`/#${p}`); await expect(page.locator('h1, h2').first()).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
      expect(violations.flatMap((v) => v.nodes.map((n) => `${p} ${v.id} ${n.html.slice(0, 90)}`))).toEqual([]);
    }
  });
}
