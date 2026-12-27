import { expect, test } from '@playwright/test';
import { mock, PASSWORD } from './mock';

const signIn = async (page, who, password = PASSWORD) => {
  await page.goto('/#/signin');
  await page.getByLabel('Email address').fill(`${who}@test.ph`);
  await page.locator('input[type=password]').fill(password);
  await page.getByRole('button', { name: 'Sign in to portal' }).click();
};
for (const [who, home] of [['member', '/dashboard'], ['rescuer', '/dashboard'], ['admin', '/admin']]) {
  test(`signing in opens the right page: ${who}`, async ({ page }) => {
    await mock(page); await signIn(page, who);
    await expect(page).toHaveURL(new RegExp(`#${home}$`)); await expect(page.locator('h1').first()).toBeVisible();
  });
}
test('a wrong password shows a message and stays on sign in', async ({ page }) => {
  await mock(page); await signIn(page, 'member', 'wrong-password');
  await expect(page.getByText('Invalid login credentials')).toBeVisible(); await expect(page).toHaveURL(/#\/signin$/);
});
test('signing out closes the private pages', async ({ page }) => {
  await mock(page); await signIn(page, 'member'); await expect(page).toHaveURL(/#\/dashboard$/);
  await page.getByRole('button', { name: 'Log Out' }).click(); await expect(page).not.toHaveURL(/#\/dashboard$/);
  await page.goto('/#/dashboard/applications'); await expect(page).toHaveURL(/#\/signin$/);
});
test('a new account asks the person to check their email', async ({ page }) => {
  const calls = await mock(page); await page.goto('/#/signup');
  await page.getByLabel('Full name').fill('Ana Cruz'); await page.getByLabel('Email address').fill('ana@test.ph'); await page.locator('input[type=password]').fill('secret1');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Check your email to confirm your account')).toBeVisible();
  const sent = calls.find((c) => c.path === '/auth/v1/signup').body;
  expect(sent.data).toEqual({ full_name: 'Ana Cruz' }); // the form never sends a role
});
test('forgot password sends the link', async ({ page }) => {
  const calls = await mock(page); await page.goto('/#/signin'); await page.getByText('Forgot password?').click();
  await expect(page.getByRole('heading', { name: 'Forgot your password?' })).toBeVisible();
  await page.getByLabel('Email address').fill('member@test.ph'); await page.getByRole('button', { name: 'Send the link' }).click();
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();
  expect(calls.find((c) => c.path === '/auth/v1/recover').body.email).toBe('member@test.ph');
});
test('forgot password says so when the email could not be sent', async ({ page }) => {
  await mock(page, { rejectReset: true }); await page.goto('/#/forgot');
  await page.getByLabel('Email address').fill('member@test.ph'); await page.getByRole('button', { name: 'Send the link' }).click();
  await expect(page.getByText('We could not send the email')).toBeVisible();
});
test('the new password page does not open without a valid link', async ({ page }) => {
  await mock(page); await page.goto('/#/reset'); await expect(page.getByText('This link does not work anymore')).toBeVisible();
});
