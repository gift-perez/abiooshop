/**
 * CART-01, CART-04, CART-05
 * Cart: guest adds item, login replaces guest cart with account cart,
 * new registration inherits the guest cart.
 */
import { expect, test } from '@playwright/test';
import { login, register } from './helpers';

test('guest can add a product to the cart', async ({ page }) => {
    await page.goto('/shop');
    const firstCard = page.locator('a[href*="/shop/"]').first();
    await firstCard.click();
    await page.waitForURL(/\/shop\/.+/);

    await page.getByRole('button', { name: 'Add to Cart' }).click();

    // Cart badge in nav should now show 1
    await expect(page.getByLabel('Cart')).toBeVisible();
    const badge = page.locator('a[aria-label="Cart"] span');
    await expect(badge).toHaveText('1');
});

test('logging in shows only the account cart, discarding the guest cart', async ({ page }) => {
    // Add a product as a guest first
    await page.goto('/shop');
    const firstCard = page.locator('a[href*="/shop/"]').first();
    await firstCard.click();
    await page.getByRole('button', { name: 'Add to Cart' }).click();

    // The badge should show 1 for the guest item
    await expect(page.locator('a[aria-label="Cart"] span')).toHaveText('1');

    // Now log in — the account cart should replace the guest cart
    // The seeded admin has no cart items
    await login(page, process.env.ADMIN_EMAIL ?? 'admin@example.com', process.env.ADMIN_PASSWORD ?? 'useruser');

    // After login the guest's item is gone (admin's saved cart is empty)
    const badge = page.locator('a[aria-label="Cart"] span');
    await expect(badge).not.toBeVisible();
});

test('guest cart is preserved when registering a new account', async ({ page }) => {
    // Add a product as a guest
    await page.goto('/shop');
    const firstCard = page.locator('a[href*="/shop/"]').first();
    await firstCard.click();
    await page.getByRole('button', { name: 'Add to Cart' }).click();
    await expect(page.locator('a[aria-label="Cart"] span')).toHaveText('1');

    // Register a new account — cart should merge in
    const unique = `e2e_${Date.now()}@example.com`;
    await register(page, 'E2E User', unique);

    // Cart badge still shows 1 (the guest item carried over)
    await expect(page.locator('a[aria-label="Cart"] span')).toHaveText('1');
});
