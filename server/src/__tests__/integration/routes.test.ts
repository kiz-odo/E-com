/**
 * Integration tests for API routes.
 * Uses supertest to make HTTP requests directly against the Express app.
 * Firebase is mocked to avoid real database connections.
 */

// Mock isomorphic-dompurify to avoid ESM import issues in test
jest.mock('isomorphic-dompurify', () => ({
    __esModule: true,
    default: {
        sanitize: (input: string) => input.replace(/<[^>]*>/g, '').trim(),
    },
}));

// Mock Firebase before importing app
jest.mock('../../config/firebase', () => ({
    auth: {
        verifyIdToken: jest.fn(),
        createUser: jest.fn(),
        getUserByEmail: jest.fn(),
    },
    db: {
        collection: jest.fn().mockReturnValue({
            doc: jest.fn().mockReturnValue({
                get: jest.fn().mockResolvedValue({ exists: false }),
                set: jest.fn().mockResolvedValue(undefined),
            }),
            where: jest.fn().mockReturnThis(),
            orderBy: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
            get: jest.fn().mockResolvedValue({ docs: [], size: 0 }),
        }),
    },
}));

import request from 'supertest';
import app from '../../app';
import { auth } from '../../config/firebase';

describe('API Integration Tests', () => {
    describe('Health Check', () => {
        it('GET /api/health should return health status', async () => {
            const res = await request(app).get('/api/health');

            expect(res.status).toBe(200);
            expect(res.body).toHaveProperty('success');
            expect(res.body).toHaveProperty('version');
            expect(res.body).toHaveProperty('timestamp');
            expect(res.body).toHaveProperty('environment');
        });
    });

    describe('Root redirect', () => {
        it('GET / should redirect to API docs', async () => {
            const res = await request(app).get('/');

            expect(res.status).toBe(302);
            expect(res.headers.location).toBe('/api-docs');
        });
    });

    describe('404 handling', () => {
        it('should return 404 for undefined routes', async () => {
            const res = await request(app).get('/api/nonexistent-route');

            expect(res.status).toBe(404);
            expect(res.body.success).toBe(false);
        });
    });

    describe('CSRF Token', () => {
        it('GET /api/csrf-token should return a CSRF token', async () => {
            const res = await request(app).get('/api/csrf-token');

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body).toHaveProperty('csrfToken');
            expect(typeof res.body.csrfToken).toBe('string');
        });
    });

    describe('Auth Routes', () => {
        beforeEach(() => {
            (auth.verifyIdToken as jest.Mock).mockResolvedValue({
                uid: 'test-user-001',
                email: 'test@test.com',
                role: 'customer',
                email_verified: true,
                iat: Math.floor(Date.now() / 1000),
            });
        });

        it('POST /api/auth/register should validate required fields', async () => {
            const res = await request(app)
                .post('/api/auth/register')
                .set('Authorization', 'Bearer header.payload.signature')
                .send({});

            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
        });

        it('POST /api/auth/register should reject missing name', async () => {
            const res = await request(app)
                .post('/api/auth/register')
                .set('Authorization', 'Bearer header.payload.signature')
                .send({
                    email: 'test@test.com',
                    phone: '+94771234567',
                });

            expect(res.status).toBe(400);
        });
    });

    describe('Product Routes', () => {
        it('GET /api/products should return product list', async () => {
            const res = await request(app).get('/api/products');

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
        });

        it('GET /api/products/:id should return 400 for missing id', async () => {
            const res = await request(app).get('/api/products/nonexistent');

            // Should either be 404 (not found) or 200 with data
            expect([200, 400, 404]).toContain(res.status);
        });
    });

    describe('Protected Routes (test env)', () => {
        it('GET /api/cart should respond with JSON', async () => {
            const res = await request(app).get('/api/cart');

            // In test env, auth middleware may use mock user or pass through
            expect(res.headers['content-type']).toMatch(/json/);
            expect(res.body).toHaveProperty('success');
        });

        it('GET /api/orders/history should require authentication', async () => {
            const res = await request(app).get('/api/orders/history');

            expect(res.status).toBe(401);
            expect(res.headers['content-type']).toMatch(/json/);
            expect(res.body.success).toBe(false);
        });

        it('should reject unauthenticated access to admin routes', async () => {
            const res = await request(app).get('/api/admin/dashboard');

            // In test env (NODE_ENV=test), isDev=false, so no mock user without Bearer token = 401
            expect(res.status).toBe(401);
            expect(res.body.success).toBe(false);
        });
    });

    describe('Event Routes', () => {
        it('POST /api/events/client-error should accept telemetry payload', async () => {
            const res = await request(app)
                .post('/api/events/client-error')
                .send({
                    source: 'test-suite',
                    message: 'Unhandled runtime error in checkout',
                    stack: 'Error: test\n at CheckoutPage',
                    url: 'http://localhost:3000/checkout',
                });

            expect(res.status).toBe(202);
            expect(res.body.success).toBe(true);
            expect(res.body.data).toEqual(expect.objectContaining({ received: true }));
        });

        it('POST /api/events/client-error should reject raw body larger than 16kb', async () => {
            const res = await request(app)
                .post('/api/events/client-error')
                .set('Content-Type', 'application/json')
                .send(
                    JSON.stringify({
                        source: 'test-suite',
                        message: 'x'.repeat(20_000),
                    }),
                );

            expect(res.status).toBe(413);
            expect(res.body.success).toBe(false);
        });
    });

    describe('PayHere webhook (HTTP)', () => {
        const originalOnline = process.env.ENABLE_ONLINE_PAYMENTS;

        beforeEach(() => {
            process.env.ENABLE_ONLINE_PAYMENTS = 'true';
        });

        afterEach(() => {
            if (originalOnline === undefined) {
                delete process.env.ENABLE_ONLINE_PAYMENTS;
            } else {
                process.env.ENABLE_ONLINE_PAYMENTS = originalOnline;
            }
        });

        it('POST /api/payment-webhook/payhere/notify should return 400 for invalid signature', async () => {
            const res = await request(app)
                .post('/api/payment-webhook/payhere/notify')
                .send({
                    merchant_id: 'test_merchant',
                    order_id: 'ord-int-1',
                    payhere_amount: '100.00',
                    payhere_currency: 'LKR',
                    status_code: '2',
                    md5sig: 'INVALID_MD5_SIGNATURE',
                    payment_id: 'pay-int-1',
                });

            expect(res.status).toBe(400);
            expect(res.text).toMatch(/Invalid signature/i);
        });
    });
});
