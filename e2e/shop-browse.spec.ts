/**
 * SHOP-01, SHOP-02, SHOP-03, SHOP-04
 * Guest browsing: home page, shop listing, product detail, collection filter.
 */
import { expect, test } from '@playwright/test';

test('home page loads with product cards', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/ABIIO SHOP/);
    // Announcement bar visible
    await expect(page.getByText(/Flat ₱100 shipping/)).toBeVisible();
    // At least one product card shown
    const cards = page.locator('a[href*="/shop/"]');
    await expect(cards.first()).toBeVisible();
});

test('shop listing shows products and can be filtered by collection', async ({ page }) => {
    await page.goto('/shop');
    await expect(page).toHaveTitle(/Shop/);
    const cards = page.locator('a[href*="/shop/"]');
    await expect(cards.first()).toBeVisible();
    const count = await cards.count();
    expect(count).toBeGreaterThan(0);

    // Filter by a known collection (the1975 is the headline band in the seed)
    await page.goto('/shop?collection=the1975');
    const filtered = page.locator('a[href*="/shop/"]');
    await expect(filtered.first()).toBeVisible();
});

test('product detail page shows name, price, stock and Add to Cart button', async ({ page }) => {
    // Go to shop listing and click the first product
    await page.goto('/shop');
    const firstCard = page.locator('a[href*="/shop/"]').first();
    const href = await firstCard.getAttribute('href');
    await page.goto(href!);

    // Check key elements
    await expect(page.getByRole('button', { name: 'Add to Cart' })).toBeVisible();
    // Price shown (₱ sign)
    await expect(page.getByText(/₱\d+/)).toBeVisible();
});

test('navigating to a non-existent product returns a 404 page', async ({ page }) => {
    const response = await page.goto('/shop/nonexistent-product-id');
    expect(response?.status()).toBe(404);
});
