import { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import hpp from 'hpp';
import logger from '../config/logger';

/**
 * Content Security Policy middleware.
 * Applies strict CSP in production, relaxed for development/Swagger.
 * In production: strict directives blocking inline scripts, restricting sources.
 * In development: CSP disabled for easier debugging.
 * For Swagger routes: CSP disabled (needs inline scripts/styles).
 */
export const cspMiddleware = (isSwaggerRoute: boolean = false) => {
    if (isSwaggerRoute) {
        return helmet({
            contentSecurityPolicy: false,
            crossOriginEmbedderPolicy: false,
        });
    }

    return helmet({
        contentSecurityPolicy: process.env.NODE_ENV === 'production' ? {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'strict-dynamic'"],
                styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
                imgSrc: ["'self'", "data:", "https://firebasestorage.googleapis.com", "https://*.googleusercontent.com"],
                fontSrc: ["'self'", "https://fonts.gstatic.com"],
                connectSrc: [
                    "'self'",
                    "https://*.firebaseio.com",
                    "https://*.googleapis.com",
                    "https://identitytoolkit.googleapis.com",
                    "https://securetoken.googleapis.com",
                ],
                frameSrc: ["'none'"],
                objectSrc: ["'none'"],
                baseUri: ["'self'"],
                formAction: ["'self'", "https://sandbox.payhere.lk", "https://www.payhere.lk"],
                upgradeInsecureRequests: [],
            },
            reportOnly: false,
        } : false,
        crossOriginEmbedderPolicy: false,
        hsts: process.env.NODE_ENV === 'production' ? {
            maxAge: 31536000,
            includeSubDomains: true,
            preload: true,
        } : false,
        referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
        xContentTypeOptions: true, // nosniff
        xFrameOptions: { action: 'deny' },
    });
};

/**
 * HTTP Parameter Pollution protection.
 * Prevents attackers from sending duplicate query parameters.
 */
export const hppMiddleware = hpp({
    whitelist: [
        'category',
        'sort',
        'page',
        'limit',
        'search',
        'status',
        'minPrice',
        'maxPrice',
    ],
});

/**
 * NoSQL injection prevention middleware.
 * Sanitizes req.body, req.query, and req.params to remove
 * MongoDB/Firestore operator patterns like $gt, $where, etc.
 * Also strips prototype pollution attacks.
 */
export const noSqlInjectionGuard = (req: Request, _res: Response, next: NextFunction): void => {
    const threats: string[] = [];
    sanitizeInput(req.body, threats, 'body');
    sanitizeInput(req.query, threats, 'query');
    sanitizeInput(req.params, threats, 'params');

    if (threats.length > 0) {
        logger.warn('NoSQL injection attempt detected', {
            ip: req.ip,
            path: req.path,
            method: req.method,
            threats,
            userId: req.user?.uid,
        });
    }

    next();
};

function sanitizeInput(obj: unknown, threats: string[], source: string): void {
    if (!obj || typeof obj !== 'object') return;

    const record = obj as Record<string, unknown>;

    for (const key of Object.keys(record)) {
        // Block keys starting with $ (NoSQL operators)
        if (key.startsWith('$')) {
            threats.push(`${source}.${key}: NoSQL operator in key`);
            delete record[key];
            continue;
        }

        // Block prototype pollution
        if (['__proto__', 'constructor', 'prototype'].includes(key)) {
            threats.push(`${source}.${key}: Prototype pollution attempt`);
            delete record[key];
            continue;
        }

        const value = record[key];
        if (typeof value === 'string') {
            // Remove NoSQL operator patterns from string values
            if (value.includes('$') && /\$(?:gt|gte|lt|lte|ne|in|nin|or|and|not|where|regex|exists|type|mod|all|size|elemMatch)/.test(value)) {
                threats.push(`${source}.${key}: NoSQL operator in value`);
                record[key] = value.replace(/\$\w+/g, '');
            }
            // Strip null bytes
            if (value.includes('\0')) {
                threats.push(`${source}.${key}: Null byte injection`);
                record[key] = value.replace(/\0/g, '');
            }
        } else if (typeof value === 'object') {
            sanitizeInput(value, threats, `${source}.${key}`);
        }
    }
}

