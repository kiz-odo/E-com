import { test, expect } from '@playwright/test';

test.describe('Full Shopping Cart & Checkout Funnel', () => {
    test('User can log in, add products to cart, and complete checkout', async ({ page }) => {
        // -------------------------
        // 1. Mock Required APIs
        // -------------------------

        // Mock Login
        await page.route('**/api/auth/login', async route => {
            const json = {
                success: true,
                message: 'Login successful',
                data: {
                    id: 'usr_mock_123',
                    name: 'Playwright Tester',
                    email: 'test@example.com',
                    role: 'customer',
                    loyaltyPoints: 1000,
                    addresses: []
                }
            };
            await route.fulfill({ json });
        });

        // Mock Products
        await page.route('**/api/products*', async route => {
            const json = {
                success: true,
                data: {
                    products: [
                        {
                            id: 'prod_1',
                            name_en: 'Fresh Organic Carrots',
                            basePrice: 450,
                            stock: 50,
                            isActive: true,
                            images: ['https://via.placeholder.com/150'],
                            weightOptions: [{ weight: '500g', price: 450 }]
                        }
                    ],
                    total: 1
                }
            };
            await route.fulfill({ json });
        });

        // Mock Cart Sync (which happens on login)
        await page.route('**/api/cart', async route => {
            await route.fulfill({ json: { success: true, data: { items: [] } } });
        });

        const deliveryConfig = {
            deliveryFee: 300,
            freeDeliveryThreshold: 5000,
        };

        // Mock Delivery Fee config
        await page.route('**/api/delivery/settings', async route => {
            await route.fulfill({ json: { success: true, data: deliveryConfig } });
        });

        // Mock Delivery Slots
        await page.route('**/api/delivery/slots*', async route => {
            const json = {
                success: true,
                data: [
                    { date: '2026-12-01', slot: 'morning', label: 'Morning', available: true }
                ]
            };
            await route.fulfill({ json });
        });

        // Mock Order Creation
        await page.route('**/api/orders', async route => {
            const json = {
                success: true,
                message: 'Order created',
                data: { id: 'ord_mock_789' }
            };
            await route.fulfill({ json });
        });

        // -------------------------
        // 2. Perform the Journey
        // -------------------------

        // Navigate to Login
        await page.goto('/login');
        await page.fill('input[type="email"]', 'test@example.com');
        await page.fill('input[type="password"]', 'Password123!');
        await page.click('button[type="submit"]');

        // Verify successful redirect to home or products
        await page.waitForTimeout(1000);

        // Navigate to Products page
        await page.goto('/products');
        await expect(page.getByText('Fresh Organic Carrots')).toBeVisible();

        // Add to Cart
        await page.click('button:has-text("Add")');

        // Go to Cart
        await page.goto('/cart');
        await expect(page.getByText('Fresh Organic Carrots')).toBeVisible();
        await page.click('button:has-text("Checkout")');

        // Checkout Page
        await expect(page).toHaveURL(/.*checkout/);

        // Fill out checkout details
        await page.fill('input[placeholder*="Line 1" i], input[name*="addressLine1" i]', '123 Mock Street');
        await page.fill('input[placeholder*="City" i], input[name*="city" i]', 'Colombo');
        await page.fill('input[placeholder*="Phone" i], input[name*="contactPhone" i]', '0771234567');

        // Select Date (If a custom slot picker exists, interact generically)
        const dateInput = page.locator('button[class*="popover"]');
        if (await dateInput.isVisible()) {
            await dateInput.click();
            await page.click('[role="gridcell"]:not([disabled]) >> nth=0'); // select first available date
        }

        // Submit Order
        await page.click('button:has-text("Place Order")');

        // Wait for order success redirection
        await page.waitForURL(/.*orders\/ord_mock_789.*/, { timeout: 10000 });
        await expect(page).toHaveURL(/.*orders\/ord_mock_789.*/);
    });
});
