import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { telemetryLimiter } from '../middleware/rateLimiter';
import { sseHandler, getConnectionStats } from '../services/sse.service';
import { sendSuccess } from '../utils/response';
import logger from '../config/logger';
import { captureError } from '../config/monitoring';

const router = Router();

interface ClientErrorTelemetryPayload {
    source: string;
    message: string;
    stack?: string;
    componentStack?: string;
    digest?: string;
    filename?: string;
    lineno?: number;
    colno?: number;
    url?: string;
    userAgent?: string;
    timestamp?: string;
    level?: 'error' | 'warning';
}

const truncate = (value: unknown, maxLength: number): string | undefined => {
    if (typeof value !== 'string') return undefined;
    const normalized = value.trim();
    if (!normalized) return undefined;
    return normalized.length > maxLength
        ? `${normalized.slice(0, maxLength - 3)}...`
        : normalized;
};

const toOptionalNumber = (value: unknown): number | undefined => {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim()) {
        const parsed = Number(value);
        if (Number.isFinite(parsed)) return parsed;
    }
    return undefined;
};

/**
 * @swagger
 * /events/stream:
 *   get:
 *     tags: [Events]
 *     summary: SSE stream for real-time updates
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Server-Sent Events stream
 */
router.get('/stream', authenticate, sseHandler);

/**
 * @swagger
 * /events/stats:
 *   get:
 *     tags: [Events]
 *     summary: Get SSE connection statistics
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Connection stats
 */
router.get('/stats', authenticate, (req, res) => {
    sendSuccess(res, getConnectionStats(), 'SSE stats retrieved');
});

/**
 * @swagger
 * /events/client-error:
 *   post:
 *     tags: [Events]
 *     summary: Ingest client runtime error telemetry
 *     description: Receives frontend runtime error payloads for production monitoring.
 *     responses:
 *       202:
 *         description: Telemetry accepted
 *       400:
 *         description: Invalid telemetry payload
 *       429:
 *         description: Too many telemetry reports
 */
router.post('/client-error', telemetryLimiter, (req, res) => {
    const body = (req.body && typeof req.body === 'object')
        ? req.body as Record<string, unknown>
        : {};

    const source = truncate(body.source, 64);
    const message = truncate(body.message, 2000);

    if (!source || !message) {
        res.status(400).json({
            success: false,
            message: 'source and message are required',
        });
        return;
    }

    const levelValue = truncate(body.level, 16);
    const level: 'error' | 'warning' = levelValue === 'warning' ? 'warning' : 'error';

    const payload: ClientErrorTelemetryPayload = {
        source,
        message,
        stack: truncate(body.stack, 8000),
        componentStack: truncate(body.componentStack, 8000),
        digest: truncate(body.digest, 256),
        filename: truncate(body.filename, 2048),
        lineno: toOptionalNumber(body.lineno),
        colno: toOptionalNumber(body.colno),
        url: truncate(body.url, 2048),
        userAgent: truncate(body.userAgent, 1024),
        timestamp: truncate(body.timestamp, 64),
        level,
    };

    const metadata = {
        ...payload,
        ip: req.ip,
        authHeaderPresent: Boolean(req.headers.authorization),
        requestUserAgent: truncate(req.get('user-agent'), 1024),
    };

    if (payload.level === 'warning') {
        logger.warn('Client runtime warning telemetry', metadata);
    } else {
        logger.error('Client runtime error telemetry', metadata);
        // Forward genuine client-side errors to Sentry when configured.
        const clientError = new Error(`[client:${payload.source}] ${payload.message}`);
        if (payload.stack) clientError.stack = payload.stack;
        captureError(clientError, metadata);
    }

    sendSuccess(res, { received: true }, 'Client error telemetry received', 202);
});

export default router;
