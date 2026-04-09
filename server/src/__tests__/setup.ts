// Mock isomorphic-dompurify globally to avoid ESM import chain issues
// (@exodus/bytes/encoding-lite uses ESM exports that Jest can't parse)
jest.mock('isomorphic-dompurify', () => ({
    __esModule: true,
    default: {
        sanitize: (input: string, _opts?: unknown) => input.replace(/<[^>]*>/g, '').trim(),
    },
}));

// Global test setup
process.env.NODE_ENV = 'test';
process.env.ENABLE_DEV_AUTH_FALLBACK = 'false';
process.env.PORT = '5001';
process.env.CORS_ORIGINS = 'http://localhost:3000';
process.env.PAYHERE_MERCHANT_ID = 'test_merchant';
process.env.PAYHERE_SECRET = 'test_secret';
process.env.PAYHERE_SANDBOX = 'true';
process.env.MIN_ORDER_AMOUNT = '1000';
process.env.LOYALTY_POINTS_PER_100 = '5';
process.env.FREE_DELIVERY_THRESHOLD = '3000';
process.env.DELIVERY_FEE = '250';
process.env.LOW_STOCK_THRESHOLD = '10';

// Suppress console output during tests
jest.spyOn(console, 'log').mockImplementation(() => { });
jest.spyOn(console, 'error').mockImplementation(() => { });
