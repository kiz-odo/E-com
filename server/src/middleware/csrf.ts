import { doubleCsrf } from 'csrf-csrf';
import { Request, Response, NextFunction } from 'express';

/**
 * CSRF protection using the Double Submit Cookie pattern.
 * 
 * How it works:
 * 1. Server generates a CSRF token and sets it in a cookie
 * 2. Client reads the cookie and sends the token in the `x-csrf-token` header
 * 3. Server validates that the cookie and header match
 * 
 * Excluded routes:
 * - Payment webhooks (Payhere callbacks don't have our cookies)
 * - Client telemetry ingestion (browser crash reports may not carry CSRF header)
 * - Swagger API docs
 * - Safe methods (GET, HEAD, OPTIONS)
 * - Test environment
 */

// SECURITY: Enforce a real CSRF secret in production.
// In development/test, fall back to a dev-only secret for convenience.
const CSRF_SECRET = process.env.CSRF_SECRET;
if (!CSRF_SECRET && process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: CSRF_SECRET environment variable must be set in production');
}
const effectiveCsrfSecret = CSRF_SECRET || 'veggie-ecom-csrf-secret-dev-only';

const {
    generateCsrfToken,
    doubleCsrfProtection,
} = doubleCsrf({
    getSecret: () => effectiveCsrfSecret,
    getSessionIdentifier: (req) => {
        // Use authenticated user UID or IP as session identifier.
        // For anonymous users behind proxies where req.ip is undefined, tokens
        // are interchangeable — acceptable since CSRF primarily protects
        // authenticated state-changing operations.
        return req.user?.uid || req.ip || 'anonymous';
    },
    cookieName: '__csrf',
    cookieOptions: {
        httpOnly: true,
        sameSite: 'strict',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
    },
    getCsrfTokenFromRequest: (req) => {
        return req.headers['x-csrf-token'] as string;
    },
});

/**
 * Middleware that skips CSRF for specific paths.
 * Webhooks and API docs don't need CSRF protection.
 */
export const csrfProtection = (req: Request, res: Response, next: NextFunction): void => {
    // Skip CSRF for webhook routes (external callbacks)
    if (req.path.startsWith('/api/payment-webhook')) {
        return next();
    }

    // Skip CSRF for client telemetry route (no state-changing business data)
    if (req.path.startsWith('/api/events/client-error')) {
        return next();
    }

    // Skip CSRF for Swagger docs
    if (req.path.startsWith('/api-docs')) {
        return next();
    }

    // Skip CSRF for GET, HEAD, OPTIONS (safe methods)
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        return next();
    }

    // Skip in test environment
    if (process.env.NODE_ENV === 'test') {
        return next();
    }

    doubleCsrfProtection(req, res, next);
};

/**
 * Endpoint handler to generate and return a CSRF token.
 * Frontend should call GET /api/csrf-token before making POST/PUT/DELETE requests.
 */
export const getCsrfToken = (req: Request, res: Response): void => {
    const token = generateCsrfToken(req, res);
    res.json({ success: true, csrfToken: token });
};
