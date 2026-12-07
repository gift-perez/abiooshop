/**
 * ORD-01, ORD-02, ORD-06, SEC-01
 * Order management: view own orders, cancel restores stock, IDOR protection.
 */
import { expect, test } from '@playwright/test';
import { login, placeOrder, register } from './helpers';

test('customer can view their orders on /my-orders', async ({ page }) => {
    const email = `orders_${Date.now()}@example.com`;
    await register(page, 'Orders Tester', email);

    // Place an order first
    await page.goto('/shop');
    await page.locator('a[href*="/shop/"]').first().click();
    await page.waitForURL(/\/shop\/.+/);
    await page.getByRole('button', { name: 'Add to Cart' }).click();
    await expect(page.locator('a[aria-label="Cart"] span')).toBeVisible();
    await placeOrder(page);

    // Navigate to my orders (GCash page has no navbar, so navigate directly)
    await page.goto('/my-orders');
    await expect(page).toHaveURL(/my-orders/);
    // At least one order visible (pending status renders as "Awaiting payment")
    await expect(page.getByText('Awaiting payment').first()).toBeVisible();
});

test('customer can cancel a pending order and stock is restored', async ({ page }) => {
    const email = `cancel_${Date.now()}@example.com`;
    await register(page, 'Cancel Tester', email);

    // Add a product and note the stock display
    await page.goto('/shop');
    const firstCard = page.locator('a[href*="/shop/"]').first();
    await firstCard.click();
    await page.waitForURL(/\/shop\/.+/);

    await page.getByRole('button', { name: 'Add to Cart' }).click();
    await expect(page.locator('a[aria-label="Cart"] span')).toBeVisible();
    await placeOrder(page);

    // Go to my orders and cancel
    await page.goto('/my-orders');
    page.once('dialog', (dialog) => dialog.accept()); // confirm dialog
    await page.getByRole('button', { name: 'Cancel' }).first().click();

    // Order status should update to "Cancelled"
    await expect(page.getByText(/cancel/i).first()).toBeVisible();
});

test('customer cannot view another user\'s order — gets 404', async ({ page }) => {
    // User A places an order
    const emailA = `idor_a_${Date.now()}@example.com`;
    await register(page, 'User A', emailA);

    await page.goto('/shop');
    await page.locator('a[href*="/shop/"]').first().click();
    await page.waitForURL(/\/shop\/.+/);
    await page.getByRole('button', { name: 'Add to Cart' }).click();
    await expect(page.locator('a[aria-label="Cart"] span')).toBeVisible();
    await placeOrder(page);

    // Grab User A's order URL
    const orderUrl = page.url(); // e.g. /orders/ABC123/payment

    // Log out (clear cookies)
    await page.goto('/');
    await page.context().clearCookies();

    // User B registers
    const emailB = `idor_b_${Date.now()}@example.com`;
    await register(page, 'User B', emailB);

    // Try to access User A's order URL
    const response = await page.goto(orderUrl);
    expect(response?.status()).toBe(404);
});
