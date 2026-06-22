import { test, expect } from '@playwright/test';

/**
 * Unauthenticated flows against a running API + Next dev server (Playwright webServer).
 * No real Firebase login — covers redirects and public shop paths.
 */
test.describe('Login and checkout (unauthenticated)', () => {
    test('checkout redirects away from protected flow when not logged in', async ({ page }) => {
        await page.goto('/checkout', { waitUntil: 'domcontentloaded' });
        await page.waitForURL(/\/(login|cart)/, { timeout: 15_000 });
        expect(page.url()).toMatch(/\/(login|cart)/);
    });

    test('login page shows email field and submit', async ({ page }) => {
        await page.goto('/login');
        await expect(page.getByLabel('Email').first()).toBeVisible();
        await expect(page.locator('form').locator('button[type="submit"]').first()).toBeVisible();
    });

    test('cart page loads for guest', async ({ page }) => {
        await page.goto('/cart');
        await expect(page.locator('body')).toBeVisible();
        const body = await page.locator('body').innerText();
        expect(body.length).toBeGreaterThan(0);
    });
});

test.describe('Products to cart (guest)', () => {
    test('products page loads with navigable content', async ({ page }) => {
        await page.goto('/products', { waitUntil: 'domcontentloaded' });
        await expect(page).toHaveTitle(/Veggie|Products/i);
        await expect(page.locator('main, [role="main"], body').first()).toBeVisible();
    });
});
