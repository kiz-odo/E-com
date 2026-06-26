import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';

/**
 * Key generator: per-user when authenticated, per-IP otherwise.
 */
const userOrIpKey = (req: Request): string => {
    return req.user?.uid || req.ip || 'unknown';
};

/**
 * Custom rate limit exceeded handler with logging.
 */
const rateLimitHandler = (_req: Request, res: Response): void => {
    res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again later.',
        retryAfter: res.getHeader('Retry-After'),
    });
};

/**
 * General API rate limiter (per-user or per-IP)
 */
export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200,
    message: {
        success: false,
        message: 'Too many requests. Please try again later.',
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: userOrIpKey,
    handler: rateLimitHandler,
    skip: (req) => {
        // Skip health check endpoint from rate limiting
        return req.path === '/api/health' || req.path === '/health';
    },
});

/**
 * Stricter rate limiter for auth endpoints (IP-based only — prevents brute force)
 */
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // Tightened from 20
    message: {
        success: false,
        message: 'Too many authentication attempts. Please try again in 15 minutes.',
    },
    standardHeaders: true,
    legacyHeaders: false,
    // IP-only for auth (user isn't authenticated yet)
    keyGenerator: (req) => req.ip || 'unknown',
    handler: rateLimitHandler,
});

/**
 * Rate limiter for sensitive operations (payments, orders, subscriptions)
 * Uses per-user limiting (falls back to IP if unauthenticated)
 */
export const sensitiveLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30, // Tightened from 50
    message: {
        success: false,
        message: 'Too many requests for this operation. Please try again later.',
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: userOrIpKey,
    handler: rateLimitHandler,
});

/**
 * Strict rate limiter for file upload operations (per-user)
 */
export const uploadLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 15, // Tightened from 20
    message: {
        success: false,
        message: 'Too many uploads. Please try again later.',
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: userOrIpKey,
    handler: rateLimitHandler,
});

/**
 * Very strict limiter for password reset / account recovery (IP-based)
 */
export const passwordResetLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5,
    message: {
        success: false,
        message: 'Too many password reset attempts. Please try again in an hour.',
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => req.ip || 'unknown',
    handler: rateLimitHandler,
});

/**
 * Limiter for unauthenticated client telemetry ingestion (e.g. client-error).
 * IP-based and tight: caps how many error reports a single origin can push so a
 * misbehaving (or malicious) client cannot flood the logs or exhaust the Sentry
 * quota. A genuine app reports far fewer than this in a 5-minute window.
 */
export const telemetryLimiter = rateLimit({
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 30,
    message: {
        success: false,
        message: 'Too many telemetry reports. Please try again later.',
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => req.ip || 'unknown',
    handler: rateLimitHandler,
});
