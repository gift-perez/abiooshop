import { type Page, expect } from '@playwright/test';

export const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? 'admin@example.com';
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'useruser';

/** Login and wait for the redirect to settle. */
export async function login(page: Page, email: string, password: string) {
    await page.goto('/login');
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Log in' }).click();
    await page.waitForURL((url) => !url.pathname.includes('/login'));
}

/** Register a new account and wait for redirect. */
export async function register(
    page: Page,
    name: string,
    email: string,
    password = 'password123',
) {
    await page.goto('/register');
    await page.getByLabel('Name').fill(name);
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByLabel('Confirm password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.waitForURL((url) => !url.pathname.includes('/register'));
}

/** Fill the checkout form and submit; waits for redirect to payment page. */
export async function placeOrder(page: Page) {
    await page.goto('/checkout');
    await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
    await page.getByLabel('Receiver Name').fill('Test Customer');
    await page.getByLabel('Receiver Address').fill('123 Test Street, Makati City, Metro Manila');
    await page.getByLabel('Receiver Phone').fill('09171234567');
    await page.getByRole('button', { name: /Place order/i }).click();
    await page.waitForURL(/\/orders\/.*\/payment/);
}
