import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger';
import { captureError } from '../config/monitoring';

/**
 * Custom application error class
 */
export class AppError extends Error {
    statusCode: number;
    isOperational: boolean;

    constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        this.name = 'AppError';
    }
}

/**
 * Global error handling middleware.
 * In production, never expose raw internal error messages.
 */
export const errorHandler = (
    err: AppError | Error,
    req: Request,
    res: Response,
    _next: NextFunction
): void => {
    const statusCode = 'statusCode' in err ? err.statusCode : 500;
    const isOperational = 'isOperational' in err ? err.isOperational : false;

    // Structured logging via Winston
    logger.error(`${req.method} ${req.path} — ${err.message}`, {
        statusCode,
        isOperational,
        method: req.method,
        path: req.path,
        ip: req.ip,
        userId: req.user?.uid,
        stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
    });

    // Report non-operational (unexpected) 5xx errors to Sentry when configured.
    if (!isOperational && statusCode >= 500) {
        captureError(err, {
            method: req.method,
            path: req.path,
            userId: req.user?.uid,
        });
    }

    res.status(statusCode).json({
        success: false,
        message: process.env.NODE_ENV === 'production' && !isOperational
            ? 'An unexpected error occurred'
            : err.message,
        ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
    });
};

/**
 * 404 handler for undefined routes
 */
export const notFoundHandler = (_req: Request, res: Response): void => {
    res.status(404).json({
        success: false,
        message: 'The requested resource was not found.',
    });
};
