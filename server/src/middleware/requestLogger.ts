import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger';

type RequestWithId = Request & { requestId?: string };
type LogBody = Record<string, unknown>;

/**
 * Request/Response logging middleware for debugging and audit trails.
 * Logs API request details and response status for all endpoints.
 * 
 * In production: logs method, path, status, duration, user ID
 * In development: adds request body (sanitized) and query params
 */
export const requestLogger = (req: Request, res: Response, next: NextFunction): void => {
    const start = Date.now();
    const requestId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Attach request ID for correlation
    (req as RequestWithId).requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    // Log request
    const logData: Record<string, unknown> = {
        requestId,
        method: req.method,
        path: req.path,
        ip: req.ip,
        userAgent: req.get('user-agent')?.substring(0, 100),
    };

    if (process.env.NODE_ENV !== 'production') {
        // Include query params and sanitized body in dev/staging
        if (Object.keys(req.query).length > 0) {
            logData.query = req.query;
        }
        if (req.body && Object.keys(req.body).length > 0) {
            logData.body = sanitizeLogBody(req.body);
        }
    }

    logger.debug('API Request', logData);

    // Log response on finish
    res.on('finish', () => {
        const duration = Date.now() - start;
        const responseLog: Record<string, unknown> = {
            requestId,
            method: req.method,
            path: req.path,
            status: res.statusCode,
            duration: `${duration}ms`,
            userId: req.user?.uid,
        };

        // Log level based on status code
        if (res.statusCode >= 500) {
            logger.error('API Response — Server Error', responseLog);
        } else if (res.statusCode >= 400) {
            logger.warn('API Response — Client Error', responseLog);
        } else if (duration > 3000) {
            logger.warn('API Response — Slow Request', responseLog);
        } else {
            logger.info('API Response', responseLog);
        }
    });

    next();
};

/**
 * Sanitize request body for logging — remove sensitive fields.
 */
function sanitizeLogBody(body: LogBody): LogBody {
    const sensitiveFields = ['password', 'token', 'secret', 'creditCard', 'cvv', 'cardNumber', 'bankReference'];
    const sanitized: LogBody = {};

    for (const [key, value] of Object.entries(body)) {
        if (sensitiveFields.some(field => key.toLowerCase().includes(field.toLowerCase()))) {
            sanitized[key] = '[REDACTED]';
        } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            sanitized[key] = sanitizeLogBody(value as LogBody);
        } else {
            sanitized[key] = value;
        }
    }
    return sanitized;
}

/**
 * Error logging middleware — captures unhandled errors with full context.
 * Use as the last error handler in the middleware chain.
 */
export const errorLogger = (err: Error, req: Request, _res: Response, next: NextFunction): void => {
    logger.error('Unhandled Error', {
        requestId: (req as RequestWithId).requestId,
        error: err.message,
        stack: err.stack,
        method: req.method,
        path: req.path,
        userId: req.user?.uid,
        ip: req.ip,
    });
    next(err);
};
