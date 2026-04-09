import { Request, Response, NextFunction } from 'express';
import DOMPurify from 'isomorphic-dompurify';

import { ZodSchema, ZodError } from 'zod';

/**
 * Validation middleware factory using Zod-style schemas.
 * Falls back to simple required-field checking when no schema is provided.
 */
export const validateBody = (schemaOrFields: string[] | ZodSchema<unknown>) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        if (Array.isArray(schemaOrFields)) {
            const missingFields: string[] = [];
            for (const field of schemaOrFields) {
                if (req.body[field] === undefined || req.body[field] === null || req.body[field] === '') {
                    missingFields.push(field);
                }
            }
            if (missingFields.length > 0) {
                res.status(400).json({
                    success: false,
                    message: `Missing required fields: ${missingFields.join(', ')}`,
                });
                return;
            }
        } else {
            try {
                // Parse body with Zod schema. This throws ZodError on failure.
                req.body = schemaOrFields.parse(req.body);
            } catch (error) {
                if (error instanceof ZodError) {
                    res.status(400).json({
                        success: false,
                        message: 'Validation failed',
                        errors: error.issues,
                    });
                    return;
                }
            }
        }

        next();
    };
};

/**
 * Sanitize string fields in request body to prevent XSS.
 * Uses DOMPurify for robust HTML sanitization instead of simple regex.
 */
export const sanitizeBody = (req: Request, _res: Response, next: NextFunction): void => {
    if (req.body && typeof req.body === 'object') {
        sanitizeObject(req.body);
    }
    next();
};

function sanitizeValue(value: string): string {
    // DOMPurify strips all HTML tags and dangerous content
    return DOMPurify.sanitize(value, { ALLOWED_TAGS: [] }).trim();
}

function sanitizeObject(obj: Record<string, unknown>): void {
    for (const key of Object.keys(obj)) {
        const value = obj[key];
        if (typeof value === 'string') {
            obj[key] = sanitizeValue(value);
        } else if (value && typeof value === 'object' && !Array.isArray(value)) {
            sanitizeObject(value as Record<string, unknown>);
        } else if (Array.isArray(value)) {
            obj[key] = value.map(item => {
                if (typeof item === 'string') return sanitizeValue(item);
                if (item && typeof item === 'object' && !Array.isArray(item)) {
                    sanitizeObject(item as Record<string, unknown>);
                }
                return item;
            });
        }
    }
}
