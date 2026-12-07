/**
 * ADM-01, ADM-05, ADM-11, ADM-12, SEC-06
 * Admin panel access: admin sees it, customer gets 403, guest gets redirect.
 */
import { expect, test } from '@playwright/test';
import { ADMIN_EMAIL, ADMIN_PASSWORD, login, register } from './helpers';

test('unauthenticated user is redirected to login from admin routes', async ({ page }) => {
    const response = await page.goto('/admin/products');
    // Laravel redirects to /login (302 → 200 on /login)
    await expect(page).toHaveURL(/\/login/);
});

test('customer gets 403 on all admin routes', async ({ page }) => {
    const email = `customer_${Date.now()}@example.com`;
    await register(page, 'Regular Customer', email);

    // Try each admin route — all should return 403
    for (const path of ['/admin/products', '/admin/orders']) {
        const response = await page.goto(path);
        expect(
            response?.status(),
            `Expected 403 on ${path}`,
        ).toBe(403);
    }
});

test('admin can view the product list', async ({ page }) => {
    await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await page.goto('/admin/products');
    await expect(page).toHaveURL(/\/admin\/products/);
    // The page renders product rows
    await expect(page.getByRole('heading', { name: /product/i }).first()).toBeVisible();
});

test('admin can view all orders', async ({ page }) => {
    await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await page.goto('/admin/orders');
    await expect(page).toHaveURL(/\/admin\/orders/);
    await expect(page.getByRole('heading', { name: /order/i }).first()).toBeVisible();
});
