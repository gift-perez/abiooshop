/**
 * CHK-01, CHK-03, CHK-05, ORD-04
 * Checkout flow: guest redirect, full order placement, demo payment.
 */
import { expect, test } from '@playwright/test';
import { login, placeOrder, register } from './helpers';

test('guest is redirected to login from /checkout', async ({ page }) => {
    await page.goto('/checkout');
    await expect(page).toHaveURL(/\/login/);
});

test('logged-in user can place an order and simulate payment', async ({ page }) => {
    // Register a fresh account for this test
    const email = `checkout_${Date.now()}@example.com`;
    await register(page, 'Checkout Tester', email);

    // Add a product to cart
    await page.goto('/shop');
    await page.locator('a[href*="/shop/"]').first().click();
    await page.waitForURL(/\/shop\/.+/);
    await page.getByRole('button', { name: 'Add to Cart' }).click();
    await expect(page.locator('a[aria-label="Cart"] span')).toBeVisible();

    // Go through checkout
    await placeOrder(page);

    // Now on GCash payment page — simulate payment
    await expect(page.getByRole('heading', { name: 'GCash' })).toBeVisible();
    await page.getByRole('button', { name: 'Pay Now' }).click();

    // Success: the page shows a confirmation
    await expect(page.getByText('Payment received. Love it if we made it.')).toBeVisible();
});

test('phone validation rejects a non-PH format', async ({ page }) => {
    const email = `phone_${Date.now()}@example.com`;
    await register(page, 'Phone Tester', email);

    await page.goto('/shop');
    await page.locator('a[href*="/shop/"]').first().click();
    await page.waitForURL(/\/shop\/.+/);
    await page.getByRole('button', { name: 'Add to Cart' }).click();
    await expect(page.locator('a[aria-label="Cart"] span')).toBeVisible();

    await page.goto('/checkout');
    await page.getByLabel('Receiver Name').fill('Test Customer');
    await page.getByLabel('Receiver Address').fill('123 Test Street, Makati');
    await page.getByLabel('Receiver Phone').fill('+1-555-0100'); // US number
    await page.getByRole('button', { name: /Place order/i }).click();

    // Should stay on /checkout and show a validation error
    await expect(page).toHaveURL(/checkout/);
    await expect(page.getByText(/valid PH mobile number/i)).toBeVisible();
});

test('empty cart redirects to cart page with an error', async ({ page }) => {
    // Log in with the admin account which has no cart items
    await login(page, process.env.ADMIN_EMAIL ?? 'admin@example.com', process.env.ADMIN_PASSWORD ?? 'useruser');

    await page.goto('/checkout');
    // Should bounce back to /cart
    await expect(page).toHaveURL(/\/cart/);
});
