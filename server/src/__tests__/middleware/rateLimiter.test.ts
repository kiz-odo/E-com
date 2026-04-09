/**
 * Rate Limiter Middleware Tests
 */

import { apiLimiter, authLimiter, sensitiveLimiter, uploadLimiter } from '../../middleware/rateLimiter';

describe('Rate Limiter Middleware', () => {
    it('apiLimiter should be defined and be a function', () => {
        expect(apiLimiter).toBeDefined();
        expect(typeof apiLimiter).toBe('function');
    });

    it('authLimiter should be defined and be a function', () => {
        expect(authLimiter).toBeDefined();
        expect(typeof authLimiter).toBe('function');
    });

    it('sensitiveLimiter should be defined and be a function', () => {
        expect(sensitiveLimiter).toBeDefined();
        expect(typeof sensitiveLimiter).toBe('function');
    });

    it('uploadLimiter should be defined and be a function', () => {
        expect(uploadLimiter).toBeDefined();
        expect(typeof uploadLimiter).toBe('function');
    });
});
