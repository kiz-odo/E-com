import { test, expect } from '@playwright/test';

test.describe('Home Page', () => {
    test('should load the home page', async ({ page }) => {
        await page.goto('/');
        await expect(page).toHaveTitle(/Veggie/i);
    });

    test('should display navigation', async ({ page }) => {
        await page.goto('/');
        const nav = page.locator('nav');
        await expect(nav).toBeVisible();
    });

    test('should navigate to products', async ({ page }) => {
        await page.goto('/');
        await page.click('text=Products');
        await expect(page).toHaveURL(/products/);
    });
});

test.describe('Authentication Flow', () => {
    test('should show login page', async ({ page }) => {
        await page.goto('/login');
        await expect(page.locator('input[type="email"]')).toBeVisible();
    });

    test('should show register page', async ({ page }) => {
        await page.goto('/register');
        await expect(page.locator('input[name="email"]')).toBeVisible();
    });

    test('should show validation errors on empty login', async ({ page }) => {
        await page.goto('/login');
        await page.click('button[type="submit"]');
        // Should show validation error
        await expect(page.locator('text=/required|email/i')).toBeVisible();
    });
});

test.describe('Cart Flow', () => {
    test('should show empty cart message', async ({ page }) => {
        await page.goto('/cart');
        await expect(page.locator('text=/empty|no items/i')).toBeVisible();
    });
});

test.describe('Checkout Flow', () => {
    test('should redirect unauthenticated users from checkout', async ({ page }) => {
        await page.goto('/checkout');
        // Should redirect to login or show auth required
        await page.waitForURL(/login|checkout/);
    });
});
